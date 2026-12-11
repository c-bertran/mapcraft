import { describe, expect, it } from 'vitest';
import { locationOf, setLocation, setTool, termsOf, toolOf } from './blockUse';

describe('advancement block use', () => {
	const vanilla = { type: 'minecraft:all_of', terms: [
		{ type: 'minecraft:location_check', predicate: { block: { blocks: 'minecraft:jukebox' } } },
		{ type: 'minecraft:match_tool', predicate: { items: 'minecraft:stick' } }
	] };
	it('reads the all_of wrapper, a list or a single condition', () => {
		expect(termsOf(vanilla)).toHaveLength(2);
		expect(termsOf(vanilla.terms)).toHaveLength(2);
		expect(termsOf(vanilla.terms[0])).toHaveLength(1);
		expect(termsOf(undefined)).toEqual([]);
		expect(toolOf(vanilla)).toEqual({ items: 'minecraft:stick' });
	});
	it('builds the flat list: location_check then match_tool', () => {
		const l = setLocation(undefined, { biomes: 'minecraft:meadow' });
		expect(setTool(l, { items: 'minecraft:torch' })).toEqual([
			{ type: 'minecraft:location_check', predicate: { biomes: 'minecraft:meadow' } },
			{ type: 'minecraft:match_tool', predicate: { items: 'minecraft:torch' } }
		]);
	});
	it('reads match_block, replaces it by a location_check and keeps unrelated conditions', () => {
		const v = [{ type: 'minecraft:match_block', blocks: 'minecraft:dried_ghast', state: { waterlogged: 'true' } }, { type: 'minecraft:random_chance', chance: 0.5 }];
		expect(locationOf(v)).toEqual({ block: { blocks: 'minecraft:dried_ghast', state: { waterlogged: 'true' } } });
		expect(setLocation(v, { smokey: false })).toEqual([
			{ type: 'minecraft:random_chance', chance: 0.5 },
			{ type: 'minecraft:location_check', predicate: { smokey: false } }
		]);
	});
	it('drops empty predicates, keeps 0 and false, and never emits an empty list', () => {
		expect(setLocation(undefined, {})).toBeUndefined();
		expect(setLocation(undefined, { smokey: false })).toEqual([{ type: 'minecraft:location_check', predicate: { smokey: false } }]);
		expect(setTool(setTool(undefined, { items: 'minecraft:a' }), undefined)).toBeUndefined();
		const keep = [{ type: 'minecraft:random_chance', chance: 0 }];
		expect(setTool(keep, { count: 0 })).toEqual([...keep, { type: 'minecraft:match_tool', predicate: { count: 0 } }]);
	});
});
