import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { bakeResources, makeResolver } from './baker.ts';
import { meshSection } from './mesh.ts';
import { indexZip } from './zip.ts';

const faces = (texture: (dir: string) => string, cull = true, extra = {}) => Object.fromEntries(['down', 'up', 'north', 'south', 'west', 'east']
	.map((dir) => [dir, { texture: texture(dir), ...(cull ? { cullface: dir } : {}), ...extra }]));
const files: Record<string, unknown> = {
	'models/block/cube_all.json': { elements: [{ from: [0, 0, 0], to: [16, 16, 16], faces: faces(() => '#all') }] },
	'models/block/stone.json': { parent: 'block/cube_all', textures: { all: 'block/stone' } },
	'models/block/grass_block.json': { textures: { top: 'block/grass_block_top', side: 'block/stone' },
		elements: [{ from: [0, 0, 0], to: [16, 16, 16], faces: { ...faces(() => '#side'), up: { texture: '#top', cullface: 'up', tintindex: 0 } } }] },
	'models/block/poppy.json': { textures: { cross: 'block/poppy' }, elements: [0, 1].map((i) => ({
		from: [0.8, 0, 8], to: [15.2, 16, 8], rotation: { origin: [8, 8, 8], axis: 'y', angle: i ? -45 : 45, rescale: true },
		faces: { north: { texture: '#cross' }, south: { texture: '#cross' } } })) },
	'models/block/slab.json': { textures: { all: 'block/stone' }, elements: [{ from: [0, 0, 0], to: [16, 8, 16],
		faces: { ...faces(() => '#all'), up: { texture: '#all' } } }] },
	'models/block/stairs.json': { textures: { all: 'block/stone' }, elements: [{ from: [8, 8, 0], to: [16, 16, 16], faces: { east: { texture: '#all', cullface: 'east' } } }] },
	'blockstates/stone.json': { variants: { '': { model: 'block/stone' } } },
	'blockstates/grass_block.json': { variants: { 'snowy=false': { model: 'block/grass_block' } } },
	'blockstates/poppy.json': { variants: { '': { model: 'block/poppy' } } },
	'blockstates/stone_slab.json': { variants: { 'type=bottom': { model: 'block/slab' } } },
	'blockstates/stone_stairs.json': { variants: { 'facing=east': { model: 'block/stairs' }, 'facing=south': { model: 'block/stairs', y: 90, uvlock: true } } },
};
const zip = indexZip(zipSync(Object.fromEntries(Object.entries(files).map(([path, json]) => ['assets/minecraft/' + path, strToU8(JSON.stringify(json))]))));
const texture = (layer: number, average: number, opaque = true) => ({ layer, average, opaque });
const resources = bakeResources(zip, {
	'minecraft:block/stone': texture(1, 0x808080), 'minecraft:block/grass_block_top': texture(2, 0xffffff),
	'minecraft:block/poppy': texture(3, 0xff0000, false), 'minecraft:block/water_still': texture(4, 0xffffff, false),
});
const resolve = makeResolver(resources);
const quads = (id: string, props = {}) => resolve(id, props).parts.flat().flatMap((m) => m.quads);
const coords = (id: string, props: Record<string, string>, axis: number) => quads(id, props).flatMap((q) => [0, 1, 2, 3].map((i) => q.geometry.vertices[i * 5 + axis]));

describe('block baker', () => {
	it('bakes a full cube with every face culled and opaque', () => {
		const state = resolve('minecraft:stone', {});
		expect(state.opaque).toBe(true);
		expect(quads('minecraft:stone').map((q) => [q.geometry.cull, q.layer])).toEqual([[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]]);
	});
	it('bakes a cross plant as rotated, never culled planes', () => {
		expect(resolve('minecraft:poppy', {}).opaque).toBe(false);
		const xs = coords('minecraft:poppy', {}, 0);
		expect(quads('minecraft:poppy').every((q) => q.geometry.cull === -1)).toBe(true);
		expect(Math.min(...xs)).toBeLessThan(16);
		expect(Math.max(...xs)).toBeGreaterThan(240);
	});
	it('keeps a slab translucent to culling and its top face unculled', () => {
		expect(resolve('minecraft:stone_slab', { type: 'bottom' }).opaque).toBe(false);
		const up = quads('minecraft:stone_slab', { type: 'bottom' }).find((q) => q.geometry.dir === 1)!;
		expect(up.geometry.cull).toBe(-1);
		expect([0, 1, 2, 3].map((i) => up.geometry.vertices[i * 5 + 1])).toEqual([128, 128, 128, 128]);
	});
	it('rotates stairs by the variant y and moves the cullface with them', () => {
		const [east] = quads('minecraft:stone_stairs', { facing: 'south' });
		expect([east.geometry.dir, east.geometry.cull]).toEqual([3, 3]);
		expect(new Set(coords('minecraft:stone_stairs', { facing: 'south' }, 2))).toEqual(new Set([256]));
		expect(new Set(coords('minecraft:stone_stairs', { facing: 'south' }, 1))).toEqual(new Set([128, 256]));
	});
	it('fills the properties a palette leaves out with the default state', () => {
		const withDefaults = makeResolver(resources, { 'minecraft:stone_stairs': 'facing=south,half=bottom' });
		const south = withDefaults('minecraft:stone_stairs', {}).parts.flat().flatMap((m) => m.quads);
		expect(south[0].geometry.dir).toBe(3);
		expect(withDefaults('stone_stairs', { facing: 'east' }).parts.flat()[0].quads[0].geometry.dir).toBe(5);
	});
	it('tints the grass top and its relief colour', () => {
		const state = resolve('minecraft:grass_block', { snowy: 'false' });
		expect(state.tint).toBe(1);
		expect(state.topColor).toBe(0x91bd59);
		expect(quads('minecraft:grass_block', { snowy: 'false' }).filter((q) => q.geometry.tinted).map((q) => q.geometry.dir)).toEqual([1]);
	});
});

describe('section mesher', () => {
	const stone = resolve('minecraft:stone', {});
	const water = resolve('minecraft:water', {});
	const table = [undefined, stone, water, resolve('minecraft:water', { level: '8' })];
	const at = (x: number, y: number, z: number) => (y + 1) * 324 + (z + 1) * 18 + x + 1;
	const mesh = (cells: [number, number, number, number][]) => {
		const grid = new Uint16Array(18 ** 3);
		for (const [x, y, z, id] of cells) grid[at(x, y, z)] = id;
		return meshSection(grid, table, resources.fluid, 0, 0, 0)!;
	};
	it('drops the faces between two opaque blocks', () => {
		const m = mesh([[0, 0, 0, 1], [1, 0, 0, 1]]);
		expect([m.quads, m.opaqueQuads]).toEqual([10, 10]);
	});
	it('culls against a neighbour across the section border', () => {
		expect(mesh([[15, 0, 0, 1], [16, 0, 0, 1]]).quads).toBe(5);
	});
	it('draws water faces open to air after the opaque ones, full height under more water', () => {
		const m = mesh([[0, 0, 0, 2], [0, 1, 0, 2], [3, 0, 0, 1]]);
		expect([m.opaqueQuads, m.quads]).toEqual([6, 16]);
		const ys = new Set(Array.from({ length: (m.quads - 6) * 4 }, (_, i) => m.vertices[(24 + i) * 8 + 1]));
		expect([...ys].sort((a, b) => a - b)).toEqual([0, 256, 256 + 228]);
	});
	it('draws a waterfall as sides, hidden by a stone wall', () => {
		const m = mesh([[0, 0, 0, 3], [0, 1, 0, 3], [1, 0, 0, 1], [1, 1, 0, 1]]);
		expect(m.quads - m.opaqueQuads).toBe(3 + 3 + 1 + 1);
	});
});
