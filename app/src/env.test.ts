import { expect, test } from 'vitest';
import { gameDir } from './env';

test('gameDir per OS', () => {
	expect(gameDir('windows', 'C:\\Users\\a', 'C:\\Users\\a\\AppData\\Roaming', '\\')).toBe('C:\\Users\\a\\AppData\\Roaming\\.minecraft');
	expect(gameDir('macos', '/Users/a', '/Users/a/Library/Application Support', '/')).toBe('/Users/a/Library/Application Support/minecraft');
	expect(gameDir('linux', '/home/a', '/home/a/.local/share', '/')).toBe('/home/a/.minecraft');
});
