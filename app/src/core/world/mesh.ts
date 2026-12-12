import type { BakedModel, BakedState, FluidModel } from './baker.ts';
import { sectionIndices, type Chunk } from './nbt.ts';

export type SectionMesh = { origin: number[]; bounds: number[]; vertices: Int16Array; quads: number; opaqueQuads: number };

const SIDE = 18;
const PLANE = SIDE * SIDE;
const NEIGHBOURS = [-1, 1, -SIDE, SIDE, -PLANE, PLANE];
const step = [-PLANE, PLANE, -SIDE, SIDE, -1, 1];
const WATER_TINT = 5;
const span = (d: number) => (d < 0 ? [15, 15] : d > 0 ? [0, 0] : [0, 15]);

export function sectionGrid(
	chunk: (cx: number, cz: number) => Chunk | undefined,
	sx: number,
	sy: number,
	sz: number,
	palette: (chunk: Chunk, sy: number) => Uint16Array | undefined,
): Uint16Array {
	const grid = new Uint16Array(SIDE * PLANE);
	for (let dz = -1; dz <= 1; dz++) {
		for (let dx = -1; dx <= 1; dx++) {
			const c = chunk(sx + dx, sz + dz);
			if (!c) {
				continue;
			}
			const [x0, x1] = span(dx);
			const [z0, z1] = span(dz);
			for (let dy = -1; dy <= 1; dy++) {
				const ids = palette(c, sy + dy);
				if (!ids) {
					continue;
				}
				const indices = sectionIndices(c.sections.get(sy + dy)!);
				const [y0, y1] = span(dy);
				for (let y = y0; y <= y1; y++) {
					for (let z = z0; z <= z1; z++) {
						const row = (y + dy * 16 + 1) * PLANE + (z + dz * 16 + 1) * SIDE + dx * 16 + 1;
						for (let x = x0; x <= x1; x++) {
							grid[row + x] = ids[indices ? indices[y * 256 + z * 16 + x] : 0];
						}
					}
				}
			}
		}
	}
	return grid;
}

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
			const o = (this.count + i) * 8;
			const s = i * 5;
			const v = this.vertices;
			v[o] = x + data[s];
			v[o + 1] = y + data[s + 1];
			v[o + 2] = z + data[s + 2];
			v[o + 3] = data[s + 3];
			v[o + 4] = data[s + 4];
			v[o + 5] = layer;
			v[o + 6] = tint;
			v[o + 7] = shade;
		}
		this.count += 4;
	}
}

const solid = new Quads();
const clear = new Quads();

function pick(models: BakedModel[], weights: number[], x: number, y: number, z: number) {
	if (models.length === 1) {
		return models[0];
	}
	const total = weights.reduce((a, b) => a + b, 0);
	let r = (Math.imul((x * 3129871) ^ (z * 116129781) ^ y, 0x2c1b3c6d) >>> 0) % total;
	for (let i = 0; i < models.length; i++) {
		r -= weights[i];
		if (r < 0) {
			return models[i];
		}
	}
	return models[0];
}

export function meshSection(grid: Uint16Array, table: (BakedState | undefined)[], fluid: FluidModel, ox: number, oy: number, oz: number): SectionMesh | undefined {
	solid.count = 0;
	clear.count = 0;
	const opaque = Uint8Array.from(table, (s) => (s?.opaque ? 1 : 0));
	for (let y = 0; y < 16; y++) {
		for (let z = 0; z < 16; z++) {
			for (let x = 0; x < 16; x++) {
				const cell = (y + 1) * PLANE + (z + 1) * SIDE + x + 1;
				const id = grid[cell];
				const buried = NEIGHBOURS.every((offset) => opaque[grid[cell + offset]]);
				if (!id || (opaque[id] && buried)) {
					continue;
				}
				const state = table[id]!;
				const px = x * 256;
				const py = y * 256;
				const pz = z * 256;
				state.parts.forEach((models, p) => {
					if (!models.length) {
						return;
					}
					const model = pick(models, state.weights[p], ox + x, oy + y, oz + z);
					for (const { geometry: g, layer } of model.quads) {
						const next = grid[cell + step[g.cull]];
						if (g.cull >= 0 && (opaque[next] || (model.cube && next && table[next]!.parts[0]?.[0] === model))) {
							continue;
						}
						solid.push(g.vertices, px, py, pz, layer, g.tinted ? state.tint : 0, g.shade);
					}
				});
				if (state.water || state.lava) {
					const same = (next: number) => !!next && (state.lava ? table[next]!.lava : table[next]!.water);
					const model = fluid(state.lava, same(grid[cell + PLANE]) ? 9 : state.amount);
					const out = state.lava ? solid : clear;
					// shortcut: one flat height per block, faces between two levels of the same fluid are skipped (a small step can show
					// a gap); average the corner heights like the game if flowing water ever looks wrong.
					for (const { geometry: g, layer } of model.quads) {
						const next = grid[cell + step[g.dir]];
						if (!opaque[next] && !same(next)) {
							out.push(g.vertices, px, py, pz, layer, g.tinted ? WATER_TINT : 0, g.shade);
						}
					}
				}
			}
		}
	}
	const quads = (solid.count + clear.count) / 4;
	if (!quads) {
		return;
	}
	const vertices = new Int16Array((solid.count + clear.count) * 8);
	vertices.set(solid.vertices.subarray(0, solid.count * 8));
	vertices.set(clear.vertices.subarray(0, clear.count * 8), solid.count * 8);
	return { origin: [ox, oy, oz], bounds: [ox, oy, oz, ox + 16, oy + 16, oz + 16], vertices, quads, opaqueQuads: solid.count / 4 };
}
