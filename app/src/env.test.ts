import { afterEach, expect, test, vi } from 'vitest';
import { env, gameDir, initEnv, saveDirectories } from './env';

vi.mock('@tauri-apps/api/path', () => ({
	appLogDir: async () => '/logs', appDataDir: async () => '/app', dataDir: async () => '/data',
	homeDir: async () => '/home', resourceDir: async () => '/resources', sep: () => '/', tempDir: async () => '/tmp'
}));
vi.mock('@tauri-apps/api/app', () => ({ getVersion: async () => '2.0.0' }));
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => 'linux' }));
afterEach(() => vi.unstubAllGlobals());

test('gameDir per OS', () => {
	expect(gameDir('windows', 'C:\\Users\\a', 'C:\\Users\\a\\AppData\\Roaming', '\\')).toBe('C:\\Users\\a\\AppData\\Roaming\\.minecraft');
	expect(gameDir('macos', '/Users/a', '/Users/a/Library/Application Support', '/')).toBe('/Users/a/Library/Application Support/minecraft');
	expect(gameDir('linux', '/home/a', '/home/a/.local/share', '/')).toBe('/home/a/.minecraft');
});

test('directory settings round trip while invalid values do not replace defaults', async () => {
	const storage = new Map<string, string>([['mapcraft-directories', JSON.stringify({ game: '/custom-game', save: '/custom-save', resource: 123, version: 'wrong' })]]);
	vi.stubGlobal('window', { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } });
	await initEnv();
	expect(env.game).toBe('/custom-game');
	expect(env.save).toBe('/custom-save');
	expect(env.resource).toBe('/home/.minecraft/resourcepacks');
	expect(env.version).toBe('2.0.0');
	env.resource = '/custom-resources';
	saveDirectories();
	await initEnv();
	expect(env.resource).toBe('/custom-resources');
});
