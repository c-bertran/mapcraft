import { gunzipSync, unzlibSync } from 'fflate';
import { scanChunk, type Chunk } from './nbt.ts';

export type Bounds = { x0: number; z0: number; x1: number; z1: number };

let scratch = new Uint8Array(1 << 21);
function inflate(data: Uint8Array) {
	for (;;) {
		const out = unzlibSync(data, { out: scratch });
		if (out.length < scratch.length) return out;
		scratch = new Uint8Array(scratch.length * 2);
	}
}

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
		const start = (entry >>> 8) * 4096;
		const sectors = entry & 255;
		if (start + 5 > this.bytes.length) throw new Error('Invalid chunk offset');
		const length = this.view.getUint32(start);
		const compression = this.bytes[start + 4];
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
}
