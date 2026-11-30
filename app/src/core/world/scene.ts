import { makeResolver, type Baked, type BakedModel, type BakedState } from './baker.ts';
import { meshSection, sectionGrid, type SectionMesh } from './mesh.ts';
import { sectionValue, type Chunk, type Section } from './nbt.ts';
import { Region, type Bounds } from './region.ts';

const air = new Set(['minecraft:air', 'minecraft:cave_air', 'minecraft:void_air']);
const NONE = -32768;

/** Regions of one world plus the baked resources: everything both world views read. */
export class Scene {
	regions = new Map<string, { key: string; region: Region }>();
	meshes = new Map<string, SectionMesh | undefined>();
	resolve: ReturnType<typeof makeResolver>;
	table: (BakedState | undefined)[] = [undefined];
	indexOf = new Map<BakedState, number>();
	palettes = new WeakMap<Section, Uint16Array>();
	water: BakedModel | undefined;

	constructor(resources: Baked) {
		this.resolve = makeResolver(resources);
		this.water = this.resolve('minecraft:water', {}).parts[0]?.[0];
	}

	/** Region keys (path + mtime) this scene lacks or holds stale. */
	missing(keys: Record<string, string>) { return Object.keys(keys).filter((rr) => this.regions.get(rr)?.key !== keys[rr]); }

	/** `bytes` empty when the file doesn't exist. Any change drops every mesh (they read across borders). */
	setRegion(rr: string, key: string, bytes: Uint8Array) {
		this.regions.set(rr, { key, region: new Region(bytes) });
		this.meshes.clear();
	}

	/** Scan every chunk of the area and its one-chunk border. */
	load({ x0, z0, x1, z1 }: Bounds) {
		for (let cz = (z0 >> 4) - 1; cz <= (z1 >> 4) + 1; cz++) for (let cx = (x0 >> 4) - 1; cx <= (x1 >> 4) + 1; cx++) this.chunk(cx, cz);
	}

	chunk = (cx: number, cz: number): Chunk | undefined => this.regions.get(`${cx >> 5},${cz >> 5}`)?.region.chunk(cx, cz);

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

	/** Top block height and state index per column, row-major from (x0, z0). */
	surface({ x0, z0, x1, z1 }: Bounds) {
		const w = x1 - x0 + 1, h = z1 - z0 + 1, top = new Int16Array(w * h).fill(NONE), ids = new Uint16Array(w * h);
		for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
			const chunk = this.chunk(x >> 4, z >> 4);
			if (!chunk) continue;
			const column = (z & 15) * 16 + (x & 15), y = chunk.top[column];
			if (y === NONE) continue;
			const palette = this.palette(chunk, y >> 4), section = chunk.sections.get(y >> 4);
			const id = section && palette![sectionValue(section, (y & 15) * 256 + column)];
			if (!id) continue;
			const i = (z - z0) * w + x - x0;
			top[i] = y; ids[i] = id;
		}
		return { w, h, top, ids };
	}

	/** The relief as a 32-bit BMP: no compression to spend time on, and any <img> or <image> shows it. */
	reliefBmp(area: Bounds) {
		const { w, h, rgba } = this.relief(area), bmp = new Uint8Array(54 + w * h * 4), view = new DataView(bmp.buffer);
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
	relief(area: Bounds) {
		const { w, h, top, ids } = this.surface(area), rgba = new Uint8ClampedArray(w * h * 4);
		for (let i = 0; i < ids.length; i++) {
			if (!ids[i]) continue;
			const north = i >= w ? top[i - w] : NONE, color = this.table[ids[i]]!.topColor;
			const shade = north === NONE ? 1 : top[i] > north ? 1.12 : top[i] < north ? 0.82 : 1;
			rgba[i * 4] = (color >> 16 & 255) * shade; rgba[i * 4 + 1] = (color >> 8 & 255) * shade; rgba[i * 4 + 2] = (color & 255) * shade;
			rgba[i * 4 + 3] = 255;
		}
		return { w, h, rgba };
	}

	/** Lowest surface block of the area, or undefined when nothing is loaded. */
	floor(area: Bounds) {
		let low = Infinity;
		for (const y of this.surface(area).top) if (y !== NONE && y < low) low = y;
		return Number.isFinite(low) ? low : undefined;
	}

	/** Section coordinates covering the area between y0 and y1, nearest to `points` (x, z pairs) first. */
	sections({ x0, z0, x1, z1 }: Bounds, y0: number, y1: number, points: number[][]) {
		const out: { s: number[]; d: number }[] = [];
		for (let sz = z0 >> 4; sz <= z1 >> 4; sz++) for (let sx = x0 >> 4; sx <= x1 >> 4; sx++) {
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
		const mesh = meshSection(sectionGrid(this.chunk, sx, sy, sz, this.palette), this.table, this.water, sx * 16, sy * 16, sz * 16);
		this.meshes.set(key, mesh);
		return mesh;
	}
}
