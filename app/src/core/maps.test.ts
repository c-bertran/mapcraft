import { describe, expect, it } from 'vitest';
import { listMaps } from './maps';

describe('listMaps', () => {
	it('keeps worlds only, with their icon', () => {
		const out = listMaps('/s', [
			{ name: 'a', isDirectory: true, hasLevelDat: true, icon: 'data:image/png;base64,AA==' },
			{ name: 'b', isDirectory: true, hasLevelDat: true, icon: false },
			{ name: 'not-a-world', isDirectory: true, hasLevelDat: false, icon: false },
			{ name: 'file.txt', isDirectory: false, hasLevelDat: true, icon: false }
		]);
		expect(out).toEqual([
			{ icon: 'data:image/png;base64,AA==', name: 'a', path: '/s/a' },
			{ icon: false, name: 'b', path: '/s/b' }
		]);
	});

	it('returns an empty list for no worlds', () => {
		expect(listMaps('/s', [])).toEqual([]);
	});
});
