import { describe, expect, it } from 'vitest';
import { generate, readFurnace, readSmithing, readStonecutter, readTable, readType, writeFurnace, writeSmithing, writeStonecutter, writeTable } from './recipe';
import type { MapData } from '../mapFile';

const furnace = (type: string, recipe: string, result: string, experience: number, time: number) => writeFurnace(type, { recipe, result, experience, time });
const iron = (type: string, time: number) => furnace(type, 'minecraft:iron_ore', 'minecraft:iron_ingot', 0.7, time);
const beef = (type: string, time: number) => furnace(type, 'minecraft:beef', 'minecraft:cooked_beef', 0.35, time);

const shaped = writeTable({ cases: ['minecraft:stick', '', '', 'minecraft:stick', '', '', '', '', '', 'minecraft:torch'], count: 4, exact: true, group: 'light' });
const shapeless = writeTable({ cases: ['minecraft:stick', 'minecraft:coal', '', '', 'minecraft:torch'], count: 2, exact: false });
const smelting = iron('minecraft:smelting', 10);
const stonecutting = writeStonecutter({ recipe: 'minecraft:stone', result: 'minecraft:stone_bricks', count: 1 });
const smithing = writeSmithing({ template: 'minecraft:netherite_upgrade_smithing_template', base: 'minecraft:diamond_sword', addition: 'minecraft:netherite_ingot', result: 'minecraft:netherite_sword' });
const furnaces = {
	smelting,
	blasting: iron('minecraft:blasting', 5),
	smoking: beef('minecraft:smoking', 5),
	campfire: beef('minecraft:campfire_cooking', 30),
};

const map: MapData = {
	version: 2, zones: [], cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, advancements: [],
	recipes: Object.entries({ shaped, shapeless, ...furnaces, stonecutting, smithing }).map(([name, data]) => ({ name, data })),
};

describe('recipe generator', () => {
	const { datapack } = generate(map);
	it('matches snapshot', () => expect(datapack).toMatchSnapshot());
	it('writes into the singular recipe folder', () => expect(Object.keys(datapack)).toContain('data/mapcraft-data/recipe/shaped.json'));
	it('uses plain id strings, no {item} objects', () => {
		expect(shaped).toMatchObject({ key: { A: 'minecraft:stick' }, pattern: ['A  ', 'A  ', '   '], result: { id: 'minecraft:torch', count: 4 } });
		expect(shapeless.ingredients).toEqual(['minecraft:stick', 'minecraft:coal']);
		expect(smelting).toMatchObject({ ingredient: 'minecraft:iron_ore', cookingtime: 200, experience: 0.7, result: { id: 'minecraft:iron_ingot' } });
		expect(stonecutting).toMatchObject({ ingredient: 'minecraft:stone', result: { id: 'minecraft:stone_bricks', count: 1 } });
		expect(smithing).toMatchObject({ type: 'minecraft:smithing_transform', base: 'minecraft:diamond_sword' });
	});
	it('rejects incomplete recipes', () => {
		expect(() => furnace('minecraft:smelting', 'a', 'b', 0, 0)).toThrow('empty_time');
		expect(() => writeTable({ cases: ['', '', '', '', 'x'], count: 1, exact: false })).toThrow('empty_recipes');
	});
});

describe('recipe reader', () => {
	it('round-trips every type', () => {
		expect(writeTable(readTable(shaped))).toEqual(shaped);
		expect(writeTable(readTable(shapeless))).toEqual(shapeless);
		for (const [name, d] of Object.entries(furnaces)) {
			const type = name === 'campfire' ? 'minecraft:campfire_cooking' : `minecraft:${name}`;
			expect(writeFurnace(type, readFurnace(d))).toEqual(d);
		}
		expect(writeStonecutter(readStonecutter(stonecutting))).toEqual(stonecutting);
		expect(writeSmithing(readSmithing(smithing))).toEqual(smithing);
	});
	it('picks the UI tab', () => {
		expect([shaped, shapeless, smithing, smelting].map(readType)).toEqual(['crafting', 'player', 'minecraft:smithing', 'minecraft:smelting']);
	});
	it('reads 1.21.1 objects and plain smithing', () => {
		expect(readTable({ type: 'minecraft:crafting_shapeless', ingredients: [{ item: 'minecraft:stick' }, { tag: 'minecraft:planks' }], result: { item: 'minecraft:torch', count: 2 } }))
			.toMatchObject({ cases: ['minecraft:stick', '#minecraft:planks', '', '', 'minecraft:torch'], count: 2 });
		const old = readSmithing({ type: 'minecraft:smithing', base: { item: 'a' }, addition: { item: 'b' }, result: { item: 'c' } });
		expect(old).toEqual({ template: '', base: 'a', addition: 'b', result: 'c' });
		expect(() => writeSmithing(old)).toThrow('empty_template');
	});
});

describe('recipe ingredients as lists and tags', () => {
	const planks = ['minecraft:oak_planks', 'minecraft:birch_planks'];
	it('round-trips a shapeless with a list slot', () => {
		const d = writeTable({ cases: [planks, 'minecraft:stick', '', '', 'minecraft:chest'], count: 1, exact: false });
		expect(d.ingredients).toEqual([planks, 'minecraft:stick']);
		expect(readTable(d).cases).toEqual([planks, 'minecraft:stick', '', '', 'minecraft:chest']);
		expect(writeTable(readTable(d))).toEqual(d);
	});
	it('gives one key letter to a repeated list and keeps a tag key', () => {
		const d = writeTable({ cases: [planks, '#minecraft:logs', '', planks, '', '', '', '', '', 'minecraft:bowl'], count: 1, exact: true });
		expect(d).toMatchObject({ key: { A: planks, B: '#minecraft:logs' }, pattern: ['AB ', 'A  ', '   '] });
		expect(writeTable(readTable(d))).toEqual(d);
	});
	it('round-trips a furnace tag and a stonecutter list', () => {
		const f = writeFurnace('minecraft:smelting', { recipe: '#minecraft:logs', result: 'minecraft:charcoal', experience: 0.15, time: 10 });
		expect(f.ingredient).toBe('#minecraft:logs');
		expect(writeFurnace('minecraft:smelting', readFurnace(f))).toEqual(f);
		const s = writeStonecutter({ recipe: planks, result: 'minecraft:oak_slab', count: 2 });
		expect(s.ingredient).toEqual(planks);
		expect(writeStonecutter(readStonecutter(s))).toEqual(s);
	});
	it('writes a one-entry list as a plain id and rejects an empty list', () => {
		expect(writeStonecutter({ recipe: ['minecraft:stone'], result: 'a', count: 1 }).ingredient).toBe('minecraft:stone');
		expect(() => writeStonecutter({ recipe: [], result: 'a', count: 1 })).toThrow('empty_recipe');
	});
	it('still reads the old {item} and {tag} forms', () => {
		expect(readFurnace({ ingredient: { tag: 'minecraft:logs' }, result: 'a' }).recipe).toBe('#minecraft:logs');
		expect(readStonecutter({ ingredient: [{ item: 'a' }, { item: 'b' }], result: 'c' }).recipe).toEqual(['a', 'b']);
	});
});
