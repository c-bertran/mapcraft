import { describe, expect, it } from 'vitest';
import { gzipSync, zlibSync } from 'fflate';
import { Region, surface, blocks } from './region.ts';

const str = (s: string) => Buffer.from(s);
function int(value: number) {
	const b = Buffer.alloc(4);
	b.writeInt32BE(value);
	return b;
}
function string(value: string) {
	const b = str(value), size = Buffer.alloc(2);
	size.writeUInt16BE(b.length);
	return Buffer.concat([size, b]);
}
function tag(type: number, name: string, payload: Buffer) {
	return Buffer.concat([Buffer.from([type]), string(name), payload]);
}
const compound = (...tags: Buffer[]) => Buffer.concat([...tags, Buffer.alloc(1)]);
const list = (type: number, ...items: Buffer[]) => Buffer.concat([Buffer.from([type]), int(items.length), ...items]);
function packed(values: number[], bits: number) {
	const per = Math.floor(64 / bits);
	const b = Buffer.alloc(Math.ceil(values.length / per) * 8);
	values.forEach((v, i) => {
		const offset = Math.floor(i / per) * 8;
		b.writeBigUInt64BE(b.readBigUInt64BE(offset) | BigInt(v) << BigInt(i % per * bits), offset);
	});
	return Buffer.concat([int(b.length / 8), b]);
}

function fixture({
	slot = 0, compression = 2, status = 'minecraft:full', statusKey = 'Status', values = Array<number>(4096).fill(0),
	palette = list(8, string('minecraft:stone')), heights = Array<number>(256).fill(1), bits = 4,
} = {}) {
	const data = tag(10, '', compound(
		tag(8, statusKey, string(status)), tag(3, 'yPos', int(-4)),
		tag(9, 'block_entities', list(10, compound(tag(9, 'ticks', list(3, int(3), int(4)))))),
		tag(10, 'Heightmaps', compound(tag(12, 'WORLD_SURFACE', packed(heights, 9)))),
		tag(9, 'sections', list(10, compound(
			tag(1, 'Y', Buffer.from([252])),
			tag(10, 'block_states', compound(...(values.length ? [tag(12, 'data', packed(values, bits))] : []), tag(9, 'palette', palette))),
		))),
	));
	const payload = compression === 1 ? gzipSync(data) : compression === 2 ? zlibSync(data) : data;
	const sectors = Math.ceil((payload.length + 5) / 4096);
	const bytes = Buffer.alloc((2 + sectors) * 4096);
	bytes.writeUInt32BE(512 + sectors, slot * 4);
	bytes.writeUInt32BE(payload.length + 1, 8192);
	bytes[8196] = compression;
	bytes.set(payload, 8197);
	return bytes;
}

describe('region reader', () => {
	it.each([1, 2, 3])('decodes compression %s, negative heights and packed palettes', (compression) => {
		const heights = Array<number>(256).fill(1), values = Array<number>(4096).fill(0);
		heights[7] = 2;
		values[15] = values[256 + 7] = 8;
		const palette = list(10, ...Array.from({ length: 9 }, (_, i) => compound(tag(8, 'Name', string(i === 8 ? 'minecraft:grass_block' : 'minecraft:stone')))));
		const result = surface(fixture({ slot: 1023, compression, heights, values, palette }), { x0: -16, z0: -16, x1: -1, z1: -16 });
		expect([result.x0, result.z0, result.w, result.h]).toEqual([-16, -16, 16, 1]);
		expect([result.top[0], result.top[7], result.top[15]]).toEqual([-64, -63, -64]);
		expect([result.block[0], result.block[7], result.block[15]]).toEqual(['minecraft:stone', 'minecraft:grass_block', 'minecraft:grass_block']);
	});

	it('reads the 26.4 lowercase status key', () => {
		const result = surface(fixture({ statusKey: 'status' }), { x0: 0, z0: 0, x1: 0, z1: 0 });
		expect(result.block[0]).toBe('minecraft:stone');
	});

	it('skips unfinished or absent chunks', () => {
		const result = surface(fixture({ status: 'minecraft:empty' }), { x0: 0, z0: 0, x1: 16, z1: 0 });
		expect([...result.top]).toEqual(Array(17).fill(-32768));
		expect(result.block).toEqual(Array(17).fill(''));
	});

	it('caches parsed chunks and reads uniform sections without data', () => {
		const region = new Region(fixture({ values: [], palette: list(8, string('minecraft:water')) }));
		expect(region.chunk(0, 0)).toBe(region.chunk(0, 0));
		const result = region.surface({ x0: 0, z0: 0, x1: 0, z1: 0 });
		expect(result.block).toEqual(['minecraft:water']);
		expect(result.top[0]).toBe(-64);
	});

	it.each([
		['bare ids', list(8, string('minecraft:air'), string('minecraft:stone')), 'minecraft:stone', {}],
		['mixed', list(10, compound(tag(8, '', string('minecraft:air'))), compound(tag(8, 'id', string('minecraft:oak_stairs')), tag(10, 'properties', compound(tag(8, 'facing', string('north')))))), 'minecraft:oak_stairs', { facing: 'north' }],
		['legacy', list(10, compound(tag(8, 'Name', string('minecraft:cave_air'))), compound(tag(8, 'Name', string('minecraft:oak_stairs')), tag(10, 'Properties', compound(tag(8, 'facing', string('south')))))), 'minecraft:oak_stairs', { facing: 'south' }],
	] as const)('reads %s palettes and properties inside the box', (_, palette, id, properties) => {
		const values = Array<number>(4096).fill(0);
		values[15] = values[271] = 1;
		const bytes = fixture({ slot: 1023, values, palette });
		expect(surface(bytes, { x0: -1, x1: -1, z0: -16, z1: -16 }).block).toEqual([id]);
		expect(blocks(bytes, { x0: -2, x1: -1, z0: -16, z1: -16 }, { y0: -64, y1: -63 })).toEqual([
			{ x: -1, y: -64, z: -16, id, properties }, { x: -1, y: -63, z: -16, id, properties },
		]);
	});

	it('decodes palette indices split across the halves of a long', () => {
		const values = Array<number>(4096).fill(0);
		values[6] = 30;
		const palette = list(8, ...Array.from({ length: 31 }, (_, i) => string(String(i))));
		const result = surface(fixture({ values, palette, bits: 5 }), { x0: 6, x1: 6, z0: 0, z1: 0 });
		expect(result.block).toEqual(['30']);
	});

	it('reports unsupported compression and truncated allocation', () => {
		const bytes = fixture();
		bytes[8196] = 4;
		expect(() => new Region(bytes).chunk(0, 0)).toThrow('Unsupported compression: 4');
		bytes[8196] = 2;
		bytes.writeUInt32BE(5000, 8192);
		expect(() => new Region(bytes).chunk(0, 0)).toThrow('Invalid chunk length');
	});
});
