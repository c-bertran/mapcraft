import { describe, expect, it } from 'vitest';
import { zlibSync } from 'fflate';
import { decodePng } from './png.ts';

function png(width: number, height: number, depth: number, type: number, rows: number[][], extra: [string, number[]][] = []) {
	const chunk = (tag: string, body: Uint8Array) => {
		const out = new Uint8Array(12 + body.length), view = new DataView(out.buffer);
		view.setUint32(0, body.length);
		out.set([...tag].map((c) => c.charCodeAt(0)), 4);
		out.set(body, 8);
		return out; // the decoder ignores CRCs
	};
	const header = new Uint8Array(13), view = new DataView(header.buffer);
	view.setUint32(0, width); view.setUint32(4, height); header[8] = depth; header[9] = type;
	const parts = [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header),
		...extra.map(([tag, body]) => chunk(tag, Uint8Array.from(body))), chunk('IDAT', zlibSync(Uint8Array.from(rows.flat()))), chunk('IEND', new Uint8Array())];
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let o = 0;
	for (const p of parts) { out.set(p, o); o += p.length; }
	return out;
}

describe('png decoder', () => {
	it('undoes sub, up, average and paeth filters on RGBA', () => {
		// 2×4 RGBA, every pixel (10, 20, 30, 255) + row index: raw rows filtered by hand
		const pixel = (y: number) => [10 + y, 20 + y, 30 + y, 255];
		const rows = [
			[1, ...pixel(0), 0, 0, 0, 0], // sub: second pixel minus first = 0
			[2, 1, 1, 1, 0, 1, 1, 1, 0], // up: +1 per channel, alpha same
			[3, ...pixel(2).map((v, i) => v - (pixel(1)[i] >> 1)), ...pixel(2).map((v, i) => v - ((pixel(2)[i] + pixel(1)[i]) >> 1))],
			[4, 1, 1, 1, 0, 0, 0, 0, 0], // paeth: predictor b (up) then a (left)
		];
		const { width, height, rgba } = decodePng(png(2, 4, 8, 6, rows));
		expect([width, height]).toEqual([2, 4]);
		expect([...rgba]).toEqual([0, 0, 1, 1, 2, 2, 3, 3].flatMap(pixel));
	});
	it('expands a 2-bit palette with transparency', () => {
		const { rgba } = decodePng(png(3, 1, 2, 3, [[0, 0b00011000]], [['PLTE', [255, 0, 0, 0, 255, 0, 0, 0, 255]], ['tRNS', [0]]]));
		expect([...rgba]).toEqual([255, 0, 0, 0, 0, 255, 0, 255, 0, 0, 255, 255]);
	});
});
