import { describe, expect, it } from 'vitest';
import { rowsOf, stateOf } from './state';

describe('advancement block state', () => {
	it('round-trips exact values and ranges', () => {
		const s = { facing: 'north', age: { min: '1', max: '3' }, lit: { max: '2' } };
		expect(stateOf(rowsOf(s))).toEqual(s);
	});
	it('leaves out rows still being typed', () => {
		expect(stateOf([{ key: '', range: false, value: 'x', min: '', max: '' }, { key: 'age', range: false, value: '', min: '', max: '' }])).toBeUndefined();
		expect(stateOf([{ key: 'age', range: true, value: '', min: '', max: '' }])).toBeUndefined();
		expect(rowsOf(undefined)).toEqual([]);
	});
});
