import { describe, expect, it } from 'vitest';
import { NbtByte, NbtChunk, NbtCompound, NbtFile, NbtInt, NbtList, NbtLongArray, NbtRegion, NbtString } from 'deepslate/nbt';
import { blocks, surface } from './region.ts';

function longs(values: number[], bits: number): bigint[] {
	const per = Math.floor(64 / bits);
	const out = Array<bigint>(Math.ceil(values.length / per)).fill(0n);
	values.forEach((value, i) => { out[Math.floor(i / per)] |= BigInt(value) << BigInt(i % per * bits); });
	return out.map((value) => BigInt.asIntN(64, value));
}

function chunk(x: number, z: number, compression: 'gzip' | 'zlib' | 'none', status = 'minecraft:full') {
	const heights = Array<number>(256).fill(1);
	heights[7] = 2;
	const blocks = Array<number>(4096).fill(0);
	blocks[15] = 8; // top bit of the first signed long
	blocks[256 + 7] = 8;
	const palette = new NbtList([
		new NbtCompound().set('Name', new NbtString('minecraft:stone')),
		...Array.from({ length: 7 }, () => new NbtCompound().set('Name', new NbtString('minecraft:dirt'))),
		new NbtCompound().set('Name', new NbtString('minecraft:grass_block')),
	]);
	const states = new NbtCompound().set('palette', palette).set('data', new NbtLongArray(longs(blocks, 4)));
	const section = new NbtCompound().set('Y', new NbtByte(-4)).set('block_states', states);
	const file = NbtFile.create({ compression });
	file.root = new NbtCompound()
		.set('Status', new NbtString(status))
		.set('yPos', new NbtInt(-4))
		.set('Heightmaps', new NbtCompound().set('WORLD_SURFACE', new NbtLongArray(longs(heights, 9))))
		.set('sections', new NbtList([section]));
	return NbtChunk.create(x, z, file);
}

describe('region surface', () => {
	it.each(['gzip', 'zlib', 'none'] as const)('decodes %s, negative heights and packed palettes', (compression) => {
		const bytes = new NbtRegion([chunk(31, 31, compression)]).write();
		const result = surface(bytes, { x0: -16, z0: -16, x1: -1, z1: -16 });
		expect([result.x0, result.z0, result.w, result.h]).toEqual([-16, -16, 16, 1]);
		expect([result.top[0], result.top[7], result.top[15]]).toEqual([-64, -63, -64]);
		expect([result.block[0], result.block[7], result.block[15]]).toEqual(['minecraft:stone', 'minecraft:grass_block', 'minecraft:grass_block']);
	});

	it('skips unfinished or absent chunks', () => {
		const bytes = new NbtRegion([chunk(0, 0, 'zlib', 'minecraft:empty')]).write();
		const result = surface(bytes, { x0: 0, z0: 0, x1: 16, z1: 0 });
		expect([...result.top]).toEqual(Array(17).fill(-32768));
		expect(result.block).toEqual(Array(17).fill(''));
	});

	it('reads a uniform section without a data array', () => {
		const c = chunk(0, 0, 'zlib');
		const states = c.getRoot().getList('sections', 10).getCompound(0).getCompound('block_states');
		states.set('palette', new NbtList([new NbtCompound().set('Name', new NbtString('minecraft:water'))]));
		states.delete('data');
		c.markDirty();
		const result = surface(new NbtRegion([c]).write(), { x0: 0, z0: 0, x1: 0, z1: 0 });
		expect(result.block).toEqual(['minecraft:water']);
		expect(result.top[0]).toBe(-64);
	});

	// Seen in a real 26.3 world: palettes of bare ids, and mixed lists that wrap bare ids under ""
	it.each([
		['bare ids', new NbtList([new NbtString('minecraft:stone'), new NbtString('minecraft:water')])],
		['mixed list', new NbtList([new NbtCompound().set('', new NbtString('minecraft:stone')), new NbtCompound().set('id', new NbtString('minecraft:water')).set('properties', new NbtCompound())])],
	])('reads 26.x palettes: %s', (_, palette) => {
		const c = chunk(0, 0, 'zlib');
		const states = c.getRoot().getList('sections', 10).getCompound(0).getCompound('block_states');
		states.set('palette', palette);
		states.set('data', new NbtLongArray(longs([0, 1, ...Array<number>(4094).fill(0)], 4)));
		c.markDirty();
		expect(surface(new NbtRegion([c]).write(), { x0: 0, z0: 0, x1: 1, z1: 0 }).block).toEqual(['minecraft:stone', 'minecraft:water']);
	});

	it('reports unsupported compression', () => {
		const bytes = new NbtRegion([chunk(0, 0, 'zlib')]).write();
		bytes[8196] = 4;
		expect(() => surface(bytes, { x0: 0, z0: 0, x1: 0, z1: 0 })).toThrow('Unsupported compression: 4');
	});
});

describe('region blocks', () => {
	it.each([
		['bare', new NbtList([new NbtString('minecraft:air'), new NbtString('minecraft:stone')]), {}],
		['mixed', new NbtList([new NbtCompound().set('', new NbtString('minecraft:air')), new NbtCompound().set('id', new NbtString('minecraft:oak_stairs')).set('properties', new NbtCompound().set('facing', new NbtString('north')))]), { facing: 'north' }],
		['old', new NbtList([new NbtCompound().set('Name', new NbtString('minecraft:cave_air')), new NbtCompound().set('Name', new NbtString('minecraft:oak_stairs')).set('Properties', new NbtCompound().set('facing', new NbtString('south')))]), { facing: 'south' }],
	])('decodes %s palettes and properties inside the box', (_, palette, properties) => {
		const c = chunk(31, 31, 'zlib');
		const states = c.getRoot().getList('sections', 10).getCompound(0).getCompound('block_states');
		states.set('palette', palette);
		const values = Array<number>(4096).fill(0);
		values[15] = 1;
		values[256 + 15] = 1;
		states.set('data', new NbtLongArray(longs(values, 4)));
		c.markDirty();
		const result = blocks(new NbtRegion([c]).write(), { x0: -2, z0: -16, x1: -1, z1: -16 }, { y0: -64, y1: -63 });
		const id = Object.keys(properties).length ? 'minecraft:oak_stairs' : 'minecraft:stone';
		expect(result).toEqual([{ x: -1, y: -64, z: -16, id, properties }, { x: -1, y: -63, z: -16, id, properties }]);
	});

	it('handles uniform sections and skips unfinished chunks', () => {
		const c = chunk(0, 0, 'none');
		const states = c.getRoot().getList('sections', 10).getCompound(0).getCompound('block_states');
		states.set('palette', new NbtList([new NbtString('minecraft:water')]));
		states.delete('data');
		c.markDirty();
		const bytes = new NbtRegion([c, chunk(1, 0, 'zlib', 'minecraft:empty')]).write();
		expect(blocks(bytes, { x0: 15, z0: 0, x1: 16, z1: 0 }, { y0: -64, y1: -64 })).toEqual([
			{ x: 15, y: -64, z: 0, id: 'minecraft:water', properties: {} },
		]);
	});
});
