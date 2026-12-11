import { describe, expect, it } from 'vitest';
import { tagsOf, rowsOf as tagRows } from './damage';
import { effectsOf, rowsOf } from './effects';
import { extraOf, setEntity, viewOf, withExtra } from './entity';

describe('advancement entity predicate', () => {
	it('sets prefixed keys and never leaves an empty object', () => {
		const e = setEntity(undefined, 'team', 'red');
		expect(e).toEqual({ 'minecraft:team': 'red' });
		expect(setEntity(e, 'team', undefined)).toBeUndefined();
		expect(setEntity({ 'minecraft:flags': { is_baby: false } }, 'flags', undefined)).toBeUndefined();
	});
	it('keeps flags set to false', () => {
		expect(setEntity(undefined, 'flags', { is_baby: false })).toEqual({ 'minecraft:flags': { is_baby: false } });
	});
	it('splits the keys without a widget into raw JSON and merges them back', () => {
		const e = { 'minecraft:nbt': '{}', 'minecraft:type_specific/player': { gamemode: 'creative' } };
		expect(extraOf(e)).toEqual({ 'minecraft:type_specific/player': { gamemode: 'creative' } });
		expect(withExtra(e, undefined)).toEqual({ 'minecraft:nbt': '{}' });
		expect(withExtra(e, { 'minecraft:periodic_tick': 5 })).toEqual({ 'minecraft:nbt': '{}', 'minecraft:periodic_tick': 5 });
		expect(viewOf(e).other).toBeDefined();
		expect(viewOf({ 'minecraft:team': 'a' }).team).toBe('a');
	});
	it('round-trips effects, keeps an effect with no condition, skips rows without id', () => {
		const m = { 'minecraft:speed': { amplifier: { min: 1 }, ambient: false }, 'minecraft:poison': {} };
		expect(effectsOf(rowsOf(m))).toEqual(m);
		expect(effectsOf([{ id: ' ' }, { id: '' }])).toBeUndefined();
		expect(effectsOf([{ id: 'minecraft:speed', duration: undefined }])).toEqual({ 'minecraft:speed': {} });
	});
	it('damage tags need an id', () => {
		expect(tagsOf([{ id: undefined, expected: true }])).toBeUndefined();
		const t = [{ id: '#minecraft:is_fire', expected: false }];
		expect(tagsOf(tagRows(t))).toEqual(t);
	});
});
