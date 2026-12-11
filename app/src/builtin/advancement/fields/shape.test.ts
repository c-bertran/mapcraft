import { describe, expect, it } from 'vitest';
import { parseJsonObject, prune, pruneList, same, setKey } from './shape';

describe('advancement shape', () => {
	it('prunes unset values but keeps 0 and false', () => {
		expect(prune({ a: undefined, b: '', c: [], d: {} })).toBeUndefined();
		expect(prune({ a: 0, b: false, c: 'x' })).toEqual({ a: 0, b: false, c: 'x' });
	});
	it('sets and clears one key, keeping the others', () => {
		expect(setKey<{ a?: number, b?: number }>({ a: 1 }, 'b', 2)).toEqual({ a: 1, b: 2 });
		expect(setKey<{ a?: number }>({ a: 1 }, 'a', undefined)).toBeUndefined();
	});
	it('prunes a list', () => {
		expect(pruneList([{}, { a: 1 }])).toEqual([{ a: 1 }]);
		expect(pruneList([{}])).toBeUndefined();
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
		expect(same(undefined, undefined)).toBe(true);
		expect(same({ min: 1 }, { min: 1 })).toBe(true);
		expect(same(0, undefined)).toBe(false);
	});
});
