import { expect, it } from 'vitest';
import { emptyDraft, fromData, SLOTS, stationOf, toData } from './interface';

it('gives every station its slot count, result last', () => {
	expect(emptyDraft('player').slots).toHaveLength(5);
	expect(emptyDraft('crafting').slots).toHaveLength(10);
	expect(emptyDraft('minecraft:smoking').slots).toHaveLength(2);
	expect(emptyDraft('minecraft:smithing').slots).toHaveLength(SLOTS.smithing);
});

it('opens an unknown type like a furnace', () => {
	expect(stationOf('minecraft:crafting_special_x').layout).toBe('furnace');
});

it('round-trips a shaped 3x3 table', () => {
	const d = { ...emptyDraft('crafting', 'axe'), slots: ['a', 'a', '', 'a', 's', '', '', 's', '', 'axe'], exact: true, count: 1, group: 'tools' };
	const back = fromData('axe', toData(d));
	expect(back).toMatchObject({ station: 'crafting', slots: d.slots, exact: true, group: 'tools', count: 1 });
});

it('round-trips a shapeless 2x2 player recipe', () => {
	const d = { ...emptyDraft('player', 'p'), slots: ['a', 'b', '', '', 'r'], count: 4 };
	expect(fromData('p', toData(d))).toMatchObject({ station: 'player', slots: d.slots, count: 4, exact: false });
});

it('round-trips furnace, stonecutter and smithing', () => {
	const f = { ...emptyDraft('minecraft:blasting', 'f'), slots: ['ore', 'ingot'], experience: 0.7, time: 5 };
	expect(fromData('f', toData(f))).toMatchObject({ station: 'minecraft:blasting', slots: ['ore', 'ingot'], experience: 0.7, time: 5 });
	const s = { ...emptyDraft('minecraft:stonecutting', 's'), slots: ['stone', 'slab'], count: 2 };
	expect(fromData('s', toData(s))).toMatchObject({ station: 'minecraft:stonecutting', slots: ['stone', 'slab'], count: 2 });
	const m = { ...emptyDraft('minecraft:smithing', 'm'), slots: ['t', 'b', 'a', 'r'] };
	expect(toData(m).type).toBe('minecraft:smithing_transform');
	expect(fromData('m', toData(m))).toMatchObject({ station: 'minecraft:smithing', slots: ['t', 'b', 'a', 'r'] });
});

it('throws the core error codes on an incomplete recipe', () => {
	expect(() => toData(emptyDraft('crafting'))).toThrow('empty_recipes');
	expect(() => toData({ ...emptyDraft('minecraft:smelting'), slots: ['a', ''] })).toThrow('empty_result');
});
