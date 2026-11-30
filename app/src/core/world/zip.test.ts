import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { indexZip } from './zip.ts';

describe('client jar index', () => {
	it('reads stored and deflated entries from a view with a byte offset', () => {
		const value = strToU8('a/'.repeat(600));
		const zip = zipSync({ 'stored': [value, { level: 0 }], 'compressed': value }, {comment: 'test'});
		const padded = new Uint8Array(zip.length + 12);
		padded.set(zip, 7);
		const index = indexZip(padded.subarray(7, 7 + zip.length));
		expect([...index.names]).toEqual(['stored', 'compressed']);
		expect(index.read('stored')).toEqual(value);
		expect(index.read('compressed')).toEqual(value);
		expect(index.read('missing')).toBeUndefined();
	});
	it('rejects a truncated archive', () => {
		expect(() => indexZip(zipSync({}).subarray(1))).toThrow('central directory');
	});
});
