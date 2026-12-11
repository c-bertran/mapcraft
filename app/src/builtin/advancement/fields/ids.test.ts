import { describe, expect, it } from 'vitest';
import { idsOf, idsValue, tagInList } from './ids';

describe('advancement ids', () => {
	it('reads a string or a list', () => {
		expect(idsOf(undefined)).toEqual([]);
		expect(idsOf('#minecraft:logs')).toEqual(['#minecraft:logs']);
		expect(idsOf(['a', 'b'])).toEqual(['a', 'b']);
	});
	it('writes undefined, a lone string or a list', () => {
		expect(idsValue([])).toBeUndefined();
		expect(idsValue(['a'])).toBe('a');
		expect(idsValue(['a', 'b'])).toEqual(['a', 'b']);
		expect(idsValue(['a', 'b'], true)).toBe('b');
	});
	it('flags a tag inside a list', () => {
		expect(tagInList(['#t'])).toBe(false);
		expect(tagInList(['a', '#t'])).toBe(true);
	});
});
