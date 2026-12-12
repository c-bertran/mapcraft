import { describe, expect, it } from 'vitest';
import { CONV } from './rows';
import { extraOf, withExtra } from './entity';

describe('advancement entity predicate', () => {
	it('splits the keys without a widget into raw JSON and merges them back', () => {
		const e = { 'minecraft:nbt': '{}', 'minecraft:type_specific/player': { gamemode: 'creative' } };
		expect(extraOf(e)).toEqual({ 'minecraft:type_specific/player': { gamemode: 'creative' } });
		expect(withExtra(e, undefined)).toEqual({ 'minecraft:nbt': '{}' });
		expect(withExtra(e, { 'minecraft:periodic_tick': 5 })).toEqual({ 'minecraft:nbt': '{}', 'minecraft:periodic_tick': 5 });
	});
	it('round-trips effects, keeps an effect with no condition, skips rows without id', () => {
		const m = { 'minecraft:speed': { amplifier: { min: 1 }, ambient: false }, 'minecraft:poison': {} };
		expect(CONV.effects.from(CONV.effects.to(m))).toEqual(m);
		expect(CONV.effects.from([{ id: ' ' }, { id: '' }, {}])).toBeUndefined();
		expect(CONV.effects.from([{ id: 'minecraft:speed', duration: undefined }])).toEqual({ 'minecraft:speed': {} });
	});
	it('damage tags need an id', () => {
		expect(CONV.tags.from([{ id: undefined, expected: true }])).toBeUndefined();
		const t = [{ id: '#minecraft:is_fire', expected: false }];
		expect(CONV.tags.from(CONV.tags.to(t))).toEqual(t);
	});
});
