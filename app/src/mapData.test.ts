import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ files: new Map<string, string>(), out: {} as { editor?: Record<string, string>; datapack?: Record<string, string> } }));
vi.mock('./env', () => ({ env: { resource: '/res' } }));
vi.mock('./core/gen/trigger', () => ({ generate: () => state.out }));
vi.mock('./core/gen/cutscene', () => ({ generate: () => ({}) }));
vi.mock('@tauri-apps/plugin-fs', () => ({
	exists: async (p: string) => state.files.has(p) || [...state.files.keys()].some((k) => k.startsWith(p + '/')),
	mkdir: async () => {},
	readTextFile: async (p: string) => { if (!state.files.has(p)) throw new Error('ENOENT'); return state.files.get(p)!; },
	writeTextFile: async (p: string, c: string) => { state.files.set(p, c); },
	writeFile: async (p: string, c: Uint8Array) => { state.files.set(p, new TextDecoder().decode(c)); },
	rename: async (a: string, b: string) => { state.files.set(b, state.files.get(a)!); state.files.delete(a); },
	remove: async (p: string) => { state.files.delete(p); },
	readDir: async (root: string) => {
		const m = new Map<string, { name: string; isDirectory: boolean }>();
		for (const k of state.files.keys()) if (k.startsWith(root + '/')) { const rest = k.slice(root.length + 1), name = rest.split('/')[0]; m.set(name, { name, isDirectory: rest.includes('/') }); }
		return [...m.values()];
	},
}));

import { saveMapData, loadMapData, noteSync, queueRequest } from './mapData';

const E = '/m/datapacks/mapcraft-editor-data';
const OV = 'data/mapcraft_editor_data/function/overlay';
const tick = () => JSON.parse(state.files.get(`${E}/data/minecraft/tags/function/tick.json`)!);

describe('saveMapData editor output', () => {
	beforeEach(() => { state.files.clear(); state.out = {}; });

	it('writes the editor pack and lists exactly the tick functions present', async () => {
		state.out = { editor: { [`${OV}/trigger/tick.mcfunction`]: 'a', [`${OV}/trigger/other.mcfunction`]: 'b' } };
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(`${E}/${OV}/trigger/other.mcfunction`)).toBe('b');
		expect(JSON.parse(state.files.get(`${E}/pack.mcmeta`)!).pack.min_format).toHaveLength(2);
		expect(tick()).toEqual({ replace: false, values: ['mapcraft_editor_data:overlay/trigger/tick'] });
	});

	it('writes the highest sync number seen into a load function of the editor pack', async () => {
		noteSync(7);
		noteSync(5);
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(`${E}/data/mapcraft_editor_data/function/sync.mcfunction`)).toContain('scoreboard players set #applied MC_Sync 7');
		expect(JSON.parse(state.files.get(`${E}/data/minecraft/tags/function/load.json`)!)).toEqual({ replace: false, values: ['mapcraft_editor_data:sync'] });
	});

	it('writes a play request once, for the player or for creative and spectator, and none on the next save', async () => {
		const R = `${E}/data/mapcraft_editor_data/function/request.mcfunction`;
		queueRequest(3, 40, 'Steve');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(R)).toMatch(/^function mapcraft_editor:sync\/request \{n:\d{10},/);
		expect(state.files.get(R)).toContain('run:"execute as @a[name=Steve] run function mapcraft:cutscene/play_from {id:3,t:40}"}');
		expect(state.files.get(`${E}/data/mapcraft_editor_data/function/sync.mcfunction`)).toContain('schedule function mapcraft_editor_data:request 1t replace');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(R)).not.toContain('sync/request');
		queueRequest(4, 0, 'a b');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(R)).toContain('run:"execute as @a[gamemode=!survival,gamemode=!adventure] run function mapcraft:cutscene/play {id:4}"');
	});

	it('writes an empty tick list without editor output and wipes the owned folder', async () => {
		state.files.set(`${E}/${OV}/trigger/stale.mcfunction`, 'x');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.has(`${E}/${OV}/trigger/stale.mcfunction`)).toBe(false);
		expect(tick().values).toEqual([]);
	});

	it.each(['/abs', '../x', 'a/../x', 'c:/x'])('rejects bad editor path %s', async (p) => {
		state.out = { editor: { [p]: 'x' } };
		await expect(saveMapData('/m', await loadMapData('/m'))).rejects.toThrow('Invalid generated file path');
	});
});
