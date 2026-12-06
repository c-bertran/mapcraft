import { describe, expect, it } from 'vitest';
import { generate, readFurnace, readSmithing, readStonecutter, readTable, readType, writeFurnace, writeSmithing, writeStonecutter, writeTable } from './recipe';
import type { MapData } from '../mapFile';

const shaped = writeTable({ cases: ['minecraft:stick', '', '', 'minecraft:stick', '', '', '', '', '', 'minecraft:torch'], count: 4, exact: true, group: 'light' });
const shapeless = writeTable({ cases: ['minecraft:stick', 'minecraft:coal', '', '', 'minecraft:torch'], count: 2, exact: false });
const smelting = writeFurnace('minecraft:smelting', { recipe: 'minecraft:iron_ore', result: 'minecraft:iron_ingot', experience: 0.7, time: 10 });
const blasting = writeFurnace('minecraft:blasting', { recipe: 'minecraft:iron_ore', result: 'minecraft:iron_ingot', experience: 0.7, time: 5 });
const smoking = writeFurnace('minecraft:smoking', { recipe: 'minecraft:beef', result: 'minecraft:cooked_beef', experience: 0.35, time: 5 });
const campfire = writeFurnace('minecraft:campfire_cooking', { recipe: 'minecraft:beef', result: 'minecraft:cooked_beef', experience: 0.35, time: 30 });
const stonecutting = writeStonecutter({ recipe: 'minecraft:stone', result: 'minecraft:stone_bricks', count: 1 });
const smithing = writeSmithing({ template: 'minecraft:netherite_upgrade_smithing_template', base: 'minecraft:diamond_sword', addition: 'minecraft:netherite_ingot', result: 'minecraft:netherite_sword' });

const all = { shaped, shapeless, smelting, blasting, smoking, campfire, stonecutting, smithing };
const map: MapData = {
	version: 2, triggers: [], cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, advancements: [],
	recipes: Object.entries(all).map(([name, data]) => ({ name, data })),
};

describe('recipe generator', () => {
	it('matches snapshot', () => expect(generate(map).datapack).toMatchSnapshot());
	it('writes into the singular recipe folder', () =>
		expect(Object.keys(generate(map).datapack)).toContain('data/mapcraft-data/recipe/shaped.json'));
	it('uses plain id strings, no {item} objects', () => {
		expect(shaped).toMatchObject({ key: { A: 'minecraft:stick' }, pattern: ['A  ', 'A  ', '   '], result: { id: 'minecraft:torch', count: 4 } });
		expect(shapeless.ingredients).toEqual(['minecraft:stick', 'minecraft:coal']);
		expect(smelting).toMatchObject({ ingredient: 'minecraft:iron_ore', cookingtime: 200, experience: 0.7, result: { id: 'minecraft:iron_ingot' } });
		expect(stonecutting).toMatchObject({ ingredient: 'minecraft:stone', result: { id: 'minecraft:stone_bricks', count: 1 } });
		expect(smithing).toMatchObject({ type: 'minecraft:smithing_transform', template: expect.any(String), base: 'minecraft:diamond_sword' });
	});
	it('rejects incomplete recipes', () => {
		expect(() => writeFurnace('minecraft:smelting', { recipe: 'a', result: 'b', experience: 0, time: 0 })).toThrow('empty_time');
		expect(() => writeTable({ cases: ['', '', '', '', 'x'], count: 1, exact: false })).toThrow('empty_recipes');
	});
});

describe('recipe reader', () => {
	it('round-trips every type', () => {
		expect(writeTable(readTable(shaped))).toEqual(shaped);
		expect(writeTable(readTable(shapeless))).toEqual(shapeless);
		for (const [type, d] of [['minecraft:smelting', smelting], ['minecraft:blasting', blasting], ['minecraft:smoking', smoking], ['minecraft:campfire_cooking', campfire]] as const)
			expect(writeFurnace(type, readFurnace(d))).toEqual(d);
		expect(writeStonecutter(readStonecutter(stonecutting))).toEqual(stonecutting);
		expect(writeSmithing(readSmithing(smithing))).toEqual(smithing);
	});
	it('picks the UI tab', () => {
		expect(readType(shaped)).toBe('crafting');
		expect(readType(shapeless)).toBe('player');
		expect(readType(smithing)).toBe('minecraft:smithing');
		expect(readType(smelting)).toBe('minecraft:smelting');
	});
	it('reads 1.21.1 objects and plain smithing', () => {
		expect(readTable({ type: 'minecraft:crafting_shapeless', ingredients: [{ item: 'minecraft:stick' }, { tag: 'minecraft:planks' }], result: { item: 'minecraft:torch', count: 2 } }))
			.toMatchObject({ cases: ['minecraft:stick', '#minecraft:planks', '', '', 'minecraft:torch'], count: 2 });
		const old = readSmithing({ type: 'minecraft:smithing', base: { item: 'a' }, addition: { item: 'b' }, result: { item: 'c' } });
		expect(old).toEqual({ template: '', base: 'a', addition: 'b', result: 'c' });
		expect(() => writeSmithing(old)).toThrow('empty_template'); // the user picks a template, then it saves as smithing_transform
	});
});
