import { describe, expect, it } from 'vitest';
import { draftOf, rangeOf, toNum } from './range';

describe('advancement range', () => {
	it('keeps unset empty and an exact zero real', () => {
		expect(rangeOf(draftOf(undefined))).toBeUndefined();
		expect(rangeOf({ range: false, min: 0, max: '' })).toBe(0);
		expect(rangeOf({ range: false, min: '', max: '' })).toBeUndefined();
	});
	it('restores a maximum-only range and emits it back', () => {
		const d = draftOf({ max: 5 });
		expect(d).toEqual({ range: true, min: '', max: 5 });
		expect(rangeOf({ ...d, max: 0 })).toEqual({ max: 0 });
		expect(rangeOf({ range: true, min: '', max: '' })).toBeUndefined();
	});
	it('switches between exact and range without losing the minimum', () => {
		expect(rangeOf({ range: true, min: 5, max: '' })).toEqual({ min: 5 });
		expect(rangeOf({ ...draftOf({ min: 2, max: 8 }), range: false })).toBe(2);
		expect(draftOf(7)).toEqual({ range: false, min: 7, max: '' });
	});
	it('reads inputs', () => {
		expect(toNum('', false)).toBe('');
		expect(toNum('-', false)).toBe('');
		expect(toNum('1.5', false)).toBe(1.5);
		expect(toNum('1.9', true)).toBe(1);
		expect(toNum(0, true)).toBe(0);
	});
});
