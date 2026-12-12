import { afterEach, expect, test, vi } from 'vitest';
import { env, initEnv, saveDirectories } from './env';

vi.mock('@tauri-apps/api/path', () => ({
	appLogDir: async () => '/logs', appDataDir: async () => '/app', dataDir: async () => '/data',
	homeDir: async () => '/home', resourceDir: async () => '/resources', sep: () => '/', tempDir: async () => '/tmp'
}));
vi.mock('@tauri-apps/api/app', () => ({ getVersion: async () => '2.0.0' }));
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => 'linux' }));
afterEach(() => vi.unstubAllGlobals());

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
