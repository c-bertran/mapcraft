import { describe, expect, it } from 'vitest';
import { zlibSync } from 'fflate';
import { decodePng } from './png.ts';

function png(width: number, height: number, depth: number, type: number, rows: number[][], extra: [string, number[]][] = []) {
	const chunk = (tag: string, body: Uint8Array) => {
		const out = new Uint8Array(12 + body.length);
		const view = new DataView(out.buffer);
		view.setUint32(0, body.length);
		out.set([...tag].map((c) => c.charCodeAt(0)), 4);
		out.set(body, 8);
		return out;
	};
	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	header.set([depth, type], 8);
	const parts = [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header),
		...extra.map(([tag, body]) => chunk(tag, Uint8Array.from(body))), chunk('IDAT', zlibSync(Uint8Array.from(rows.flat()))), chunk('IEND', new Uint8Array())];
	return Uint8Array.from(parts.flatMap((p) => [...p]));
}

describe('png decoder', () => {
	it('undoes sub, up, average and paeth filters on RGBA', () => {
		const pixel = (y: number) => [10 + y, 20 + y, 30 + y, 255];
		const rows = [
			[1, ...pixel(0), 0, 0, 0, 0],
			[2, 1, 1, 1, 0, 1, 1, 1, 0],
			[3, ...pixel(2).map((v, i) => v - (pixel(1)[i] >> 1)), ...pixel(2).map((v, i) => v - ((pixel(2)[i] + pixel(1)[i]) >> 1))],
			[4, 1, 1, 1, 0, 0, 0, 0, 0],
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
