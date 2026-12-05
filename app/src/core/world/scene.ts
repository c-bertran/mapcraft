import { makeResolver, type Baked, type BakedState, type FluidModel } from './baker.ts';
import { meshSection, sectionGrid, type SectionMesh } from './mesh.ts';
import { sectionValue, type Chunk, type Section } from './nbt.ts';
import { Region, type Bounds } from './region.ts';

const air = new Set(['minecraft:air', 'minecraft:cave_air', 'minecraft:void_air']);
const NONE = -32768;

/** Chunks whose centre lies within `radius` blocks of any (x, z) point, in the order the points reach them. */
export function chunksNear(points: number[][], radius: number): number[][] {
	const seen = new Set<string>(), out: number[][] = [], r = (radius + 12) ** 2; // + half a chunk diagonal: keep grazed chunks
	for (const [x, z] of points) {
		for (let cz = Math.floor((z - radius) / 16); cz <= Math.floor((z + radius) / 16); cz++) {
			for (let cx = Math.floor((x - radius) / 16); cx <= Math.floor((x + radius) / 16); cx++) {
				const key = `${cx},${cz}`;
				if (seen.has(key) || (cx * 16 + 8 - x) ** 2 + (cz * 16 + 8 - z) ** 2 > r) continue;
				seen.add(key); out.push([cx, cz]);
			}
		}
	}
	return out;
}

/** Block bounds covering a list of chunks. */
export function chunkBounds(chunks: number[][]): Bounds {
	const xs = chunks.map((c) => c[0]), zs = chunks.map((c) => c[1]);
	return { x0: Math.min(...xs) * 16, z0: Math.min(...zs) * 16, x1: Math.max(...xs) * 16 + 15, z1: Math.max(...zs) * 16 + 15 };
}

/**
 * First cell along a ray (unit `dir`) within `max` blocks where `solid` holds: the cell, the normal of the face the ray
 * entered it by ([0, 0, 0] when it starts inside) and the distance. Amanatides–Woo voxel traversal.
 */
export function voxelRay(origin: number[], dir: number[], max: number, solid: (x: number, y: number, z: number) => boolean) {
	const cell = origin.map(Math.floor), step = dir.map(Math.sign), delta = dir.map((d) => Math.abs(1 / d));
	const next = origin.map((o, i) => step[i] > 0 ? (cell[i] + 1 - o) * delta[i] : step[i] < 0 ? (o - cell[i]) * delta[i] : Infinity);
	let t = 0, face = [0, 0, 0];
	while (t <= max) {
		if (solid(cell[0], cell[1], cell[2])) return { block: cell, face, t };
		const i = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2);
		t = next[i]; cell[i] += step[i]; next[i] += delta[i];
		face = [0, 0, 0]; face[i] = -step[i];
	}
}

/** Regions of one world plus the baked resources: everything both world views read. */
export class Scene {
	regions = new Map<string, { key: string; region: Region }>();
	meshes = new Map<string, SectionMesh | undefined>();
	resolve: ReturnType<typeof makeResolver>;
	table: (BakedState | undefined)[] = [undefined];
	indexOf = new Map<BakedState, number>();
	palettes = new WeakMap<Section, Uint16Array>();
	fluid: FluidModel;

	constructor(resources: Baked) {
		this.resolve = makeResolver(resources);
		this.fluid = resources.fluid;
	}

	/** Region keys (path + mtime) this scene lacks or holds stale. */
	missing(keys: Record<string, string>) { return Object.keys(keys).filter((rr) => this.regions.get(rr)?.key !== keys[rr]); }

	/**
	 * `bytes` empty when the file doesn't exist. Replacing a region drops every mesh (they read across borders) and
	 * returns true; a region seen for the first time keeps them.
	 */
	setRegion(rr: string, key: string, bytes: Uint8Array) {
		const replaced = this.regions.has(rr);
		this.regions.set(rr, { key, region: new Region(bytes) });
		if (replaced) this.meshes.clear();
		return replaced;
	}

	/** Scan the chunks and their neighbours (meshes and shading read one chunk across). */
	load(chunks: number[][]) {
		for (const [cx, cz] of chunks) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) this.chunk(cx + dx, cz + dz);
	}

	chunk = (cx: number, cz: number): Chunk | undefined => this.regions.get(`${cx >> 5},${cz >> 5}`)?.region.chunk(cx, cz);

	/** A block with a model to hit. Water and lava bake to empty models (the mesher draws them apart), so fluids never count. */
	solid = (x: number, y: number, z: number): boolean => {
		const chunk = this.chunk(x >> 4, z >> 4), section = chunk?.sections.get(y >> 4);
		const id = section && this.palette(chunk!, y >> 4)![sectionValue(section, (y & 15) * 256 + (z & 15) * 16 + (x & 15))];
		return !!id && this.table[id]!.parts.some((part) => part.some((model) => model.quads.length));
	};

	stateIndex(state: BakedState) {
		let i = this.indexOf.get(state);
		if (i === undefined) { i = this.table.push(state) - 1; this.indexOf.set(state, i); }
		return i;
	}

	palette = (chunk: Chunk, sy: number): Uint16Array | undefined => {
		const section = chunk.sections.get(sy);
		if (!section) return;
		let ids = this.palettes.get(section);
		if (!ids) {
			ids = Uint16Array.from(section.palette, (s) => air.has(s.id) || !s.id ? 0 : this.stateIndex(this.resolve(s.id, s.properties)));
			this.palettes.set(section, ids);
		}
		return ids;
	};

	/** Top block height and state index per column, row-major from (x0, z0). `only` ("cx,cz") leaves other chunks empty. */
	surface({ x0, z0, x1, z1 }: Bounds, only?: Set<string>) {
		const w = x1 - x0 + 1, h = z1 - z0 + 1, top = new Int16Array(w * h).fill(NONE), ids = new Uint16Array(w * h);
		for (let cz = z0 >> 4; cz <= z1 >> 4; cz++) for (let cx = x0 >> 4; cx <= x1 >> 4; cx++) {
			if (only && !only.has(`${cx},${cz}`)) continue;
			const chunk = this.chunk(cx, cz);
			if (!chunk) continue;
			for (let z = Math.max(z0, cz * 16); z <= Math.min(z1, cz * 16 + 15); z++) for (let x = Math.max(x0, cx * 16); x <= Math.min(x1, cx * 16 + 15); x++) {
				const column = (z & 15) * 16 + (x & 15), y = chunk.top[column];
				if (y === NONE) continue;
				const palette = this.palette(chunk, y >> 4), section = chunk.sections.get(y >> 4);
				const id = section && palette![sectionValue(section, (y & 15) * 256 + column)];
				if (!id) continue;
				const i = (z - z0) * w + x - x0;
				top[i] = y; ids[i] = id;
			}
		}
		return { w, h, top, ids };
	}

	/** The relief as a 32-bit BMP: no compression to spend time on, and any <img> or <image> shows it. */
	reliefBmp(area: Bounds, only?: Set<string>) {
		const { w, h, rgba } = this.relief(area, only), bmp = new Uint8Array(54 + w * h * 4), view = new DataView(bmp.buffer);
		bmp[0] = 0x42; bmp[1] = 0x4d;
		view.setUint32(2, bmp.length, true); view.setUint32(10, 54, true); view.setUint32(14, 40, true);
		view.setInt32(18, w, true); view.setInt32(22, -h, true); // negative height: rows top-down
		view.setUint16(26, 1, true); view.setUint16(28, 32, true);
		for (let i = 0; i < w * h; i++) {
			const o = 54 + i * 4;
			bmp[o] = rgba[i * 4 + 2]; bmp[o + 1] = rgba[i * 4 + 1]; bmp[o + 2] = rgba[i * 4]; bmp[o + 3] = rgba[i * 4 + 3];
		}
		return bmp;
	}

	/** One RGBA pixel per column: top block colour, shaded against its north neighbour. */
	relief(area: Bounds, only?: Set<string>) {
		const { w, h, top, ids } = this.surface(area, only), rgba = new Uint8ClampedArray(w * h * 4);
		for (let i = 0; i < ids.length; i++) {
			if (!ids[i]) continue;
			const north = i >= w ? top[i - w] : NONE, color = this.table[ids[i]]!.topColor;
			const shade = north === NONE ? 1 : top[i] > north ? 1.12 : top[i] < north ? 0.82 : 1;
			rgba[i * 4] = (color >> 16 & 255) * shade; rgba[i * 4 + 1] = (color >> 8 & 255) * shade; rgba[i * 4 + 2] = (color & 255) * shade;
			rgba[i * 4 + 3] = 255;
		}
		return { w, h, rgba };
	}

	/** Lowest and highest heightmap tops of the chunks, or undefined when none is loaded. */
	heights(chunks: number[][]) {
		let low = Infinity, high = -Infinity;
		for (const [cx, cz] of chunks) for (const y of this.chunk(cx, cz)?.top ?? []) if (y !== NONE) { low = Math.min(low, y); high = Math.max(high, y); }
		return Number.isFinite(low) ? [low, high] : undefined;
	}

	/** Section coordinates of the chunks between y0 and y1, nearest to `points` (x, z pairs) first. */
	sections(chunks: number[][], y0: number, y1: number, points: number[][]) {
		const out: { s: number[]; d: number }[] = [];
		for (const [sx, sz] of chunks) {
			if (!this.chunk(sx, sz)) continue;
			let d = Infinity;
			for (const [px, pz] of points) d = Math.min(d, (sx * 16 + 8 - px) ** 2 + (sz * 16 + 8 - pz) ** 2);
			for (let sy = y0 >> 4; sy <= y1 >> 4; sy++) out.push({ s: [sx, sy, sz], d: d + Math.abs(sy * 16 + 8 - (y0 + y1) / 2) });
		}
		return out.sort((a, b) => a.d - b.d).map((o) => o.s);
	}

	mesh(sx: number, sy: number, sz: number): SectionMesh | undefined {
		const key = `${sx},${sy},${sz}`;
		if (this.meshes.has(key)) return this.meshes.get(key);
		const mesh = meshSection(sectionGrid(this.chunk, sx, sy, sz, this.palette), this.table, this.fluid, sx * 16, sy * 16, sz * 16);
		this.meshes.set(key, mesh);
		return mesh;
	}
}
