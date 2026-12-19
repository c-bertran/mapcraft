import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ files: new Map<string, string>(), out: {} as { editor?: Record<string, string>; datapack?: Record<string, string> } }));
vi.mock('./env', () => ({ env: { resource: '/res' } }));
vi.mock('./core/gen/zone', () => ({ generate: () => state.out }));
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

import { saveMapData, loadMapData, queueRequest } from './mapData';

const E = '/m/datapacks/mapcraft-editor-data';
const OV = 'data/mapcraft-editor-data/function/overlay';
const tick = () => JSON.parse(state.files.get(`${E}/data/minecraft/tags/function/tick.json`)!);

describe('saveMapData editor output', () => {
	beforeEach(() => { state.files.clear(); state.out = {}; });

	it('writes the editor pack and lists exactly the tick functions present', async () => {
		state.out = { editor: { [`${OV}/zone/tick.mcfunction`]: 'a', [`${OV}/zone/other.mcfunction`]: 'b' } };
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(`${E}/${OV}/zone/other.mcfunction`)).toBe('b');
		expect(JSON.parse(state.files.get(`${E}/pack.mcmeta`)!).pack.min_format).toHaveLength(2);
		expect(tick()).toEqual({ replace: false, values: ['mapcraft-editor-data:overlay/zone/tick'] });
	});

	it('writes a load function of the editor pack that schedules the play request, never a reload', async () => {
		await saveMapData('/m', await loadMapData('/m'));
		const sync = state.files.get(`${E}/data/mapcraft-editor-data/function/sync.mcfunction`)!;
		expect(sync).toContain('schedule function mapcraft-editor-data:request 1t replace');
		expect(sync).not.toMatch(/reload|#applied/);
		expect(JSON.parse(state.files.get(`${E}/data/minecraft/tags/function/load.json`)!)).toEqual({ replace: false, values: ['mapcraft-editor-data:sync'] });
	});

	it('writes a play request once, for the player or for creative and spectator, and none on the next save', async () => {
		const R = `${E}/data/mapcraft-editor-data/function/request.mcfunction`;
		queueRequest(3, 40, 'Steve');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(R)).toMatch(/^function mapcraft-editor:sync\/request \{n:\d{10},/);
		expect(state.files.get(R)).toContain('run:"execute as @a[name=Steve] run function mapcraft:cutscene/play_from {id:3,t:40}"}');
		expect(state.files.get(`${E}/data/mapcraft-editor-data/function/sync.mcfunction`)).toContain('schedule function mapcraft-editor-data:request 1t replace');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(R)).not.toContain('sync/request');
		queueRequest(4, 0, 'a b');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.get(R)).toContain('run:"execute as @a[gamemode=!survival,gamemode=!adventure] run function mapcraft:cutscene/play {id:4}"');
	});

	it('writes an empty tick list without editor output and wipes the owned folder', async () => {
		state.files.set(`${E}/${OV}/zone/stale.mcfunction`, 'x');
		await saveMapData('/m', await loadMapData('/m'));
		expect(state.files.has(`${E}/${OV}/zone/stale.mcfunction`)).toBe(false);
		expect(tick().values).toEqual([]);
	});

	it('writes over the previous files (never deleted on the way), functions before tags, then drops the stale ones', async () => {
		const D = '/m/datapacks/mapcraft-data', fn = 'data/mapcraft-data/function/zone/tick.mcfunction', tag = 'data/mapcraft-data/tags/function/on/zone/1/enter.json';
		state.files.set(`${D}/${fn}`, 'old');
		state.files.set(`${D}/data/mapcraft-data/function/zone/9/enter.mcfunction`, 'gone');
		state.out = { datapack: { [tag]: '{}', [fn]: 'new' } };
		const removed: string[] = [], written: string[] = [];
		const fs = await import('@tauri-apps/plugin-fs');
		const rm = vi.spyOn(fs, 'remove').mockImplementation(async (p) => { removed.push(String(p)); state.files.delete(String(p)); });
		const wr = vi.spyOn(fs, 'writeTextFile').mockImplementation(async (p, c) => { written.push(String(p)); state.files.set(String(p), String(c)); });
		await saveMapData('/m', await loadMapData('/m'));
		rm.mockRestore(); wr.mockRestore();
		expect(removed).toEqual([`${D}/data/mapcraft-data/function/zone/9/enter.mcfunction`]);
		expect(state.files.get(`${D}/${fn}`)).toBe('new');
		expect(written.indexOf(`${D}/${fn}`)).toBeLessThan(written.indexOf(`${D}/${tag}`));
	});

	it.each(['/abs', '../x', 'a/../x', 'c:/x'])('rejects bad editor path %s', async (p) => {
		state.out = { editor: { [p]: 'x' } };
		await expect(saveMapData('/m', await loadMapData('/m'))).rejects.toThrow('Invalid generated file path');
	});
});
