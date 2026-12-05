import type { BakedModel, BakedState, FluidModel } from './baker.ts';
import { sectionIndices, type Chunk } from './nbt.ts';

/**
 * 4 vertices per quad, 8 shorts per vertex: x, y, z (1/256 block, section-local), u, v (1/256), layer, tint, shade.
 * Opaque quads come first. Every quad uses the same index pattern (0 1 2 0 2 3), so the renderer shares one index buffer.
 */
export type SectionMesh = { origin: number[]; bounds: number[]; vertices: Int16Array; quads: number; opaqueQuads: number };

const SIDE = 18, PLANE = SIDE * SIDE;
// Neighbour offsets in the padded grid, in baker direction order: down, up, north, south, west, east.
const step = [-PLANE, PLANE, -SIDE, SIDE, -1, 1];
const WATER_TINT = 5;

/**
 * State indices of one section with a one-block border taken from its neighbours, index (x+1) + (z+1)*18 + (y+1)*324.
 * `palette` maps a chunk section's palette to indices in the caller's state table (0 = nothing).
 */
export function sectionGrid(chunk: (cx: number, cz: number) => Chunk | undefined, sx: number, sy: number, sz: number,
	palette: (chunk: Chunk, sy: number) => Uint16Array | undefined): Uint16Array {
	const grid = new Uint16Array(SIDE * PLANE);
	for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
		const c = chunk(sx + dx, sz + dz);
		if (!c) continue;
		const x0 = dx < 0 ? 15 : 0, x1 = dx > 0 ? 0 : 15, z0 = dz < 0 ? 15 : 0, z1 = dz > 0 ? 0 : 15;
		for (let dy = -1; dy <= 1; dy++) {
			const ids = palette(c, sy + dy);
			if (!ids) continue;
			const indices = sectionIndices(c.sections.get(sy + dy)!);
			const y0 = dy < 0 ? 15 : 0, y1 = dy > 0 ? 0 : 15;
			for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
				const row = (y + dy * 16 + 1) * PLANE + (z + dz * 16 + 1) * SIDE + dx * 16 + 1;
				for (let x = x0; x <= x1; x++) grid[row + x] = ids[indices ? indices[y * 256 + z * 16 + x] : 0];
			}
		}
	}
	return grid;
}

// Reused between sections: the result is copied out.
class Quads {
	vertices = new Int16Array(1 << 16);
	count = 0;
	push(data: Int16Array, x: number, y: number, z: number, layer: number, tint: number, shade: number) {
		if ((this.count + 4) * 8 > this.vertices.length) {
			const grown = new Int16Array(this.vertices.length * 2);
			grown.set(this.vertices);
			this.vertices = grown;
		}
		for (let i = 0; i < 4; i++) {
			const o = (this.count + i) * 8, s = i * 5;
			this.vertices[o] = x + data[s]; this.vertices[o + 1] = y + data[s + 1]; this.vertices[o + 2] = z + data[s + 2];
			this.vertices[o + 3] = data[s + 3]; this.vertices[o + 4] = data[s + 4];
			this.vertices[o + 5] = layer; this.vertices[o + 6] = tint; this.vertices[o + 7] = shade;
		}
		this.count += 4;
	}
}

const solid = new Quads(), clear = new Quads();

function pick(models: BakedModel[], weights: number[], x: number, y: number, z: number) {
	if (models.length === 1) return models[0];
	const total = weights.reduce((a, b) => a + b, 0);
	let r = (Math.imul(x * 3129871 ^ z * 116129781 ^ y, 0x2c1b3c6d) >>> 0) % total;
	for (let i = 0; i < models.length; i++) if ((r -= weights[i]) < 0) return models[i];
	return models[0];
}

/** Mesh one 16³ section. `table[0]` and missing entries are empty. Faces against an opaque neighbour are skipped. */
export function meshSection(grid: Uint16Array, table: (BakedState | undefined)[], fluid: FluidModel,
	ox: number, oy: number, oz: number): SectionMesh | undefined {
	solid.count = clear.count = 0;
	const opaque = Uint8Array.from(table, (s) => s?.opaque ? 1 : 0);
	for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
		const cell = (y + 1) * PLANE + (z + 1) * SIDE + x + 1, id = grid[cell];
		if (!id) continue;
		// Most blocks below the surface are buried opaque cubes.
		if (opaque[id] && opaque[grid[cell - 1]] && opaque[grid[cell + 1]] && opaque[grid[cell - SIDE]] && opaque[grid[cell + SIDE]] &&
			opaque[grid[cell - PLANE]] && opaque[grid[cell + PLANE]]) continue;
		const state = table[id]!;
		for (let p = 0; p < state.parts.length; p++) {
			const models = state.parts[p];
			if (!models.length) continue;
			const model = pick(models, state.weights[p], ox + x, oy + y, oz + z);
			for (const { geometry: g, layer } of model.quads) {
				if (g.cull >= 0) {
					const next = grid[cell + step[g.cull]];
					// Cubes of the same model (glass, leaves, lava) hide their shared faces.
					if (opaque[next] || (model.cube && next && table[next]!.parts[0]?.[0] === model)) continue;
				}
				solid.push(g.vertices, x * 256, y * 256, z * 256, layer, g.tinted ? state.tint : 0, g.shade);
			}
		}
		if (state.water || state.lava) {
			const same = (next: number) => !!next && (state.lava ? table[next]!.lava : table[next]!.water);
			// Full height under the same fluid, so falls and columns join up. Water is drawn in the translucent pass.
			const model = fluid(state.lava, same(grid[cell + PLANE]) ? 9 : state.amount), out = state.lava ? solid : clear;
			// shortcut: one flat height per block, faces between two levels of the same fluid are skipped (a small step can show
			// a gap); average the corner heights like the game if flowing water ever looks wrong.
			for (const { geometry: g, layer } of model.quads) {
				const next = grid[cell + step[g.dir]];
				if (!opaque[next] && !same(next)) out.push(g.vertices, x * 256, y * 256, z * 256, layer, g.tinted ? WATER_TINT : 0, g.shade);
			}
		}
	}
	const quads = (solid.count + clear.count) / 4;
	if (!quads) return;
	const vertices = new Int16Array((solid.count + clear.count) * 8);
	vertices.set(solid.vertices.subarray(0, solid.count * 8));
	vertices.set(clear.vertices.subarray(0, clear.count * 8), solid.count * 8);
	return { origin: [ox, oy, oz], bounds: [ox, oy, oz, ox + 16, oy + 16, oz + 16], vertices, quads, opaqueQuads: solid.count / 4 };
}
