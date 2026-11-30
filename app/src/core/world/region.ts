import { gunzipSync, unzlibSync } from 'fflate';
import { scanChunk, sectionValue, type Chunk, type State } from './nbt.ts';

export type Bounds = { x0: number; z0: number; x1: number; z1: number };
export type Surface = { x0: number; z0: number; w: number; h: number; top: Int16Array; block: string[]; state: (State | undefined)[] };
export type Block = { x: number; y: number; z: number; id: string; properties: Record<string, string> };
const air = new Set(['minecraft:air', 'minecraft:cave_air', 'minecraft:void_air']);

/** Block state at local section index (y * 256 + z * 16 + x). */
export function stateAt(chunk: Chunk, y: number, index: number): State | undefined {
	const section = chunk.sections.get(y >> 4);
	return section?.palette[sectionValue(section, index)];
}

function validateBounds({ x0, z0, x1, z1 }: Bounds) {
	if (![x0, z0, x1, z1].every(Number.isInteger) || x1 < x0 || z1 < z0 ||
		Math.floor(x0 / 512) !== Math.floor(x1 / 512) || Math.floor(z0 / 512) !== Math.floor(z1 / 512)) {
		throw new Error('Surface bounds must be inside one region');
	}
}

// scanChunk keeps nothing from its input, so every chunk inflates into one reused buffer.
let scratch = new Uint8Array(1 << 21);
function inflate(data: Uint8Array) {
	for (;;) {
		const out = unzlibSync(data, { out: scratch });
		if (out.length < scratch.length) return out;
		scratch = new Uint8Array(scratch.length * 2); // maybe truncated: retry larger
	}
}

/** One .mca file. Chunks are scanned once, on first use. */
export class Region {
	bytes: Uint8Array;
	view: DataView;
	chunks = new Map<number, Chunk | undefined>();

	constructor(bytes: Uint8Array) {
		if (bytes.length < 8192 && bytes.length) throw new Error('Truncated region header');
		this.bytes = bytes;
		this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	}

	payload(slot: number) {
		const entry = this.bytes.length ? this.view.getUint32(slot * 4) : 0;
		if (!entry) return;
		const start = (entry >>> 8) * 4096, sectors = entry & 255;
		if (start + 5 > this.bytes.length) throw new Error('Invalid chunk offset');
		const length = this.view.getUint32(start), compression = this.bytes[start + 4];
		if (length < 1 || length + 4 > sectors * 4096 || start + 4 + length > this.bytes.length) throw new Error('Invalid chunk length');
		if (compression < 1 || compression > 3) throw new Error(`Unsupported compression: ${compression}`);
		return { compression, data: this.bytes.subarray(start + 5, start + 4 + length) };
	}

	chunk(cx: number, cz: number): Chunk | undefined {
		const slot = (cx & 31) + (cz & 31) * 32;
		if (this.chunks.has(slot)) return this.chunks.get(slot);
		const p = this.payload(slot);
		const chunk = p && scanChunk(p.compression === 1 ? gunzipSync(p.data) : p.compression === 2 ? inflate(p.data) : p.data);
		this.chunks.set(slot, chunk);
		return chunk;
	}

	/** Scan these chunks ahead with the platform's native, parallel inflate. */
	async preload(chunks: [number, number][]) {
		await Promise.all(chunks.map(async ([cx, cz]) => {
			const slot = (cx & 31) + (cz & 31) * 32, p = this.chunks.has(slot) ? undefined : this.payload(slot);
			if (!p || p.compression === 3) return;
			const stream = new Blob([p.data as BlobPart]).stream().pipeThrough(new DecompressionStream(p.compression === 1 ? 'gzip' : 'deflate'));
			const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
			if (!this.chunks.has(slot)) this.chunks.set(slot, scanChunk(bytes));
		}));
	}

	/** Top block per column over inclusive world bounds inside this region. */
	surface({ x0, z0, x1, z1 }: Bounds): Surface {
		validateBounds({ x0, z0, x1, z1 });
		const w = x1 - x0 + 1, h = z1 - z0 + 1;
		const top = new Int16Array(w * h).fill(-32768);
		const state = Array<State | undefined>(w * h);
		for (let cz = Math.floor(z0 / 16); cz <= Math.floor(z1 / 16); cz++) {
			for (let cx = Math.floor(x0 / 16); cx <= Math.floor(x1 / 16); cx++) {
				const chunk = this.chunk(cx, cz);
				if (!chunk) continue;
				for (let z = Math.max(z0, cz * 16); z <= Math.min(z1, cz * 16 + 15); z++) {
					for (let x = Math.max(x0, cx * 16); x <= Math.min(x1, cx * 16 + 15); x++) {
						const column = (z & 15) * 16 + (x & 15), y = chunk.top[column];
						if (y === -32768) continue;
						const found = stateAt(chunk, y, (y & 15) * 256 + column);
						if (!found?.id) continue;
						const i = (z - z0) * w + x - x0;
						top[i] = y;
						state[i] = found;
					}
				}
			}
		}
		return { x0, z0, w, h, top, state, block: Array.from(state, (s) => s?.id ?? '') };
	}
}

/** Read one region over inclusive world-coordinate bounds. Bounds must lie inside that region. */
export function surface(bytes: Uint8Array, bounds: Bounds): Surface {
	return new Region(bytes).surface(bounds);
}

/** Non-air blocks in inclusive world-coordinate bounds within one region (tests and bench). */
export function blocks(bytes: Uint8Array, bounds: Bounds, { y0, y1 }: { y0: number; y1: number }): Block[] {
	validateBounds(bounds);
	if (![y0, y1].every(Number.isInteger) || y1 < y0) throw new Error('Invalid block Y range');
	const region = new Region(bytes), result: Block[] = [];
	for (let cz = Math.floor(bounds.z0 / 16); cz <= Math.floor(bounds.z1 / 16); cz++) {
		for (let cx = Math.floor(bounds.x0 / 16); cx <= Math.floor(bounds.x1 / 16); cx++) {
			const chunk = region.chunk(cx, cz);
			if (!chunk) continue;
			for (let y = y0; y <= y1; y++) {
				for (let z = Math.max(bounds.z0, cz * 16); z <= Math.min(bounds.z1, cz * 16 + 15); z++) {
					for (let x = Math.max(bounds.x0, cx * 16); x <= Math.min(bounds.x1, cx * 16 + 15); x++) {
						const state = stateAt(chunk, y, (y & 15) * 256 + (z & 15) * 16 + (x & 15));
						if (state?.id && !air.has(state.id)) result.push({ x, y, z, ...state });
					}
				}
			}
		}
	}
	return result;
}
