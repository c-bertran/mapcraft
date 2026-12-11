import { describe, expect, it } from 'vitest';
import { setKey } from './shape';
import type { Light } from './types';

// LightField = a RangeField written under `light`.
describe('advancement light constraints', () => {
	it('accepts an empty predicate, keeps exact zero, and clears it', () => {
		expect(setKey<Light>({}, 'light', undefined)).toBeUndefined();
		expect(setKey<Light>(undefined, 'light', 0)).toEqual({ light: 0 });
		expect(setKey<Light>({ light: 0 }, 'light', undefined)).toBeUndefined();
	});
	it('preserves new ranges and switches a saved range to an exact value', () => {
		expect(setKey<Light>(undefined, 'light', { min: 3, max: 8 })).toEqual({ light: { min: 3, max: 8 } });
		expect(setKey<Light>({ light: { min: 2, max: 8 } }, 'light', 5)).toEqual({ light: 5 });
	});
});
