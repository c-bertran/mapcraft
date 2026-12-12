import { describe, expect, it } from 'vitest';
import { parseJsonObject, prune, same, setKey } from './shape';

describe('advancement shape', () => {
	it('prunes unset values but keeps 0 and false', () => {
		expect(prune({ a: undefined, b: '', c: [], d: {} })).toBeUndefined();
		expect(prune({ a: 0, b: false, c: 'x' })).toEqual({ a: 0, b: false, c: 'x' });
	});
	it('sets and clears one key, keeping the others and exact zeros', () => {
		expect(setKey({ a: 1 }, 'b', 2)).toEqual({ a: 1, b: 2 });
		expect(setKey({ a: 1 }, 'a', undefined)).toBeUndefined();
		expect(setKey(undefined, 'light', 0)).toEqual({ light: 0 });
		expect(setKey({ light: { min: 2, max: 8 } }, 'light', 5)).toEqual({ light: 5 });
	});
	it('parses a raw JSON object', () => {
		expect(parseJsonObject('  ')).toEqual({});
		expect(parseJsonObject('{}')).toEqual({ value: undefined });
		expect(parseJsonObject('{"a":1}')).toEqual({ value: { a: 1 } });
		expect(parseJsonObject('{').error).toBe('json');
		expect(parseJsonObject('[1]').error).toBe('object');
		expect(parseJsonObject('3').error).toBe('object');
	});
	it('compares by value', () => {
		expect(same({ min: 1 }, { min: 1 })).toBe(true);
		expect(same(0, undefined)).toBe(false);
	});
});
