import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import { posix } from 'node:path';

const state = vi.hoisted(() => ({ files: new Map<string, Uint8Array>(), failRead: '', opened: 0, closed: 0, writes: 0 }));
vi.mock('@tauri-apps/api/path', () => ({ resolve: async (...parts: string[]) => posix.resolve(...parts).replaceAll('\\', '/') }));
vi.mock('../env', () => ({ env: { resource: '/packs', game: '/game', version: '2.0.0' } }));
vi.mock('./packs', async (original) => {
	const actual = await original<typeof import('./packs')>();
	return { ...actual, loadEmbeddedPacks: async () => {
		const { zipSync, strToU8 } = await import('fflate');
		const meta = strToU8(JSON.stringify({ pack: { description: 'embedded', pack_format: 1 } }));
		return { datapack: zipSync({ 'pack.mcmeta': meta, 'data/mapcraft/function/install.mcfunction': strToU8('say installed') }), editor: zipSync({ 'pack.mcmeta': meta }), resourcepack: zipSync({ 'pack.mcmeta': meta, 'assets/minecraft/lang/en_us.json': strToU8('{}') }) };
	} };
});
vi.mock('@tauri-apps/plugin-fs', () => {
	const read = async (path: string) => {
		if (path === state.failRead) throw new Error('simulated read failure');
		const value = state.files.get(path);
		if (!value) throw new Error('ENOENT: ' + path);
		return value;
	};
	return {
		exists: async (path: string) => state.files.has(path) || [...state.files.keys()].some((p) => p.startsWith(path + '/')),
		mkdir: async () => {},
		readFile: read,
		readTextFile: async (path: string) => new TextDecoder().decode(await read(path)),
		writeFile: async (path: string, content: Uint8Array) => { state.files.set(path, content); state.writes++; },
		writeTextFile: async (path: string, content: string) => { state.files.set(path, new TextEncoder().encode(content)); state.writes++; },
		rename: async (from: string, to: string) => { if (!state.files.has(from)) throw new Error('ENOENT'); state.files.set(to, state.files.get(from)!); state.files.delete(from); },
		remove: async (path: string, options?: { recursive?: boolean }) => {
			state.files.delete(path);
			if (options?.recursive) for (const p of [...state.files.keys()]) if (p.startsWith(path + '/')) state.files.delete(p);
		},
		readDir: async (root: string) => {
			const entries = new Map<string, { name: string; isDirectory: boolean; isFile: boolean }>();
			for (const path of state.files.keys()) {
				if (!path.startsWith(root + '/')) continue;
				const rest = path.slice(root.length + 1), name = rest.split('/')[0];
				entries.set(name, { name, isDirectory: rest.includes('/'), isFile: !rest.includes('/') });
			}
			return [...entries.values()];
		},
		open: async (path: string) => {
			const data = await read(path); let offset = 0; state.opened++;
			return { read: async (buffer: Uint8Array) => { const n = Math.min(buffer.length, data.length - offset); buffer.set(data.subarray(offset, offset + n)); offset += n; return n; }, close: async () => { state.closed++; } };
		},
		create: async (path: string) => {
			state.files.set(path, new Uint8Array()); state.opened++;
			return { write: async (chunk: Uint8Array) => { const n = Math.min(7, chunk.length), old = state.files.get(path)!, combined = new Uint8Array(old.length + n); combined.set(old); combined.set(chunk.subarray(0, n), old.length); state.files.set(path, combined); return n; }, close: async () => { state.closed++; } };
		},
	};
});

import { installWorld, exportWorld, listWorlds, retargetWorld } from '../world';
import { loadMapData, saveMapData } from '../mapData';
import { stringifyMap } from './mapFile';
const set = (path: string, text: string) => state.files.set(path, strToU8(text));

beforeEach(() => { state.files.clear(); state.failRead = ''; state.opened = 0; state.closed = 0; state.writes = 0; set('/saves/map/level.dat', 'world'); });
describe('world installation and export', () => {
	it('reports each installation stage before the corresponding work', async () => {
		const events: { stage: string; writes: number }[] = [];
		await installWorld('/saves/map', false, (stage) => { events.push({ stage, writes: state.writes }); });
		expect(events.map((e) => e.stage)).toEqual([
			'checking', 'readingMap', 'loadingPacks', 'preparingPacks',
			'installingDatapacks', 'installingResources', 'generatingMap'
		]);
		expect(events.find((e) => e.stage === 'installingDatapacks')!.writes).toBe(0);
		expect(events.find((e) => e.stage === 'installingResources')!.writes).toBeGreaterThan(0);
		expect(events.find((e) => e.stage === 'generatingMap')!.writes).toBeGreaterThan(events.find((e) => e.stage === 'installingResources')!.writes);
	});
	it('does not report later stages when validation fails', async () => {
		const stages: string[] = [];
		await expect(installWorld('/missing', false, (stage) => { stages.push(stage); })).rejects.toThrow(/level.dat/);
		expect(stages).toEqual(['checking']);
	});
	it('lists worlds, installs both packs and preserves user functions and music', async () => {
		set('/saves/not-a-world/readme.txt', 'hello');
		set('/saves/map/datapacks/mapcraft-data/data/mapcraft-data/function/trigger/1/execute.mcfunction', 'say user code');
		set('/packs/Mapcraft_map/assets/mapcraft/sounds/theme.ogg', 'music');
		expect(await listWorlds('/saves')).toEqual([{ name: 'map', path: '/saves/map', icon: false }]);
		await installWorld('/saves/map');
		expect((await loadMapData('/saves/map')).info).toEqual({ name: 'map', minecraftVersion: '26.4' });
		expect(state.files.has('/saves/map/datapacks/mapcraft/pack.mcmeta')).toBe(true);
		expect(JSON.parse(strFromU8(state.files.get('/packs/Mapcraft_2.0.0/pack.mcmeta')!)).pack.min_format).toEqual([104, 0]);
		expect(state.files.has('/packs/Mapcraft_2.0.0/assets/minecraft/lang/en_us.json')).toBe(true);
		expect(JSON.parse(strFromU8(state.files.get('/packs/Mapcraft_map/pack.mcmeta')!)).pack.min_format).toEqual([104, 0]);
		expect(state.files.has('/packs/Mapcraft_map/assets/mapcraft/sounds.json')).toBe(true);
		expect(strFromU8(state.files.get('/saves/map/datapacks/mapcraft-data/data/mapcraft-data/function/trigger/1/execute.mcfunction')!)).toBe('say user code');
		expect(strFromU8(state.files.get('/packs/Mapcraft_map/assets/mapcraft/sounds/theme.ogg')!)).toBe('music');
	});
	it('reinstalls the default packs from zero without touching the map pack or mapcraft-data', async () => {
		set('/saves/map/datapacks/mapcraft/data/mapcraft/function/stale.mcfunction', 'old');
		set('/saves/map/datapacks/mapcraft-data/data/mapcraft-data/function/trigger/1/execute.mcfunction', 'say user code');
		set('/packs/Mapcraft_2.0.0/assets/minecraft/textures/stale.png', 'old');
		set('/packs/Mapcraft_map/assets/minecraft/textures/custom.png', 'mine');
		await installWorld('/saves/map', true);
		expect(state.files.has('/saves/map/datapacks/mapcraft/data/mapcraft/function/stale.mcfunction')).toBe(false);
		expect(state.files.has('/packs/Mapcraft_2.0.0/assets/minecraft/textures/stale.png')).toBe(false);
		expect(state.files.has('/saves/map/datapacks/mapcraft/data/mapcraft/function/install.mcfunction')).toBe(true);
		expect(state.files.has('/packs/Mapcraft_2.0.0/pack.mcmeta')).toBe(true);
		expect(strFromU8(state.files.get('/saves/map/datapacks/mapcraft-data/data/mapcraft-data/function/trigger/1/execute.mcfunction')!)).toBe('say user code');
		expect(strFromU8(state.files.get('/packs/Mapcraft_map/assets/minecraft/textures/custom.png')!)).toBe('mine');
	});
	it('installs the packs with the formats of the version the map targets, and retargets it', async () => {
		set('/saves/old/level.dat', 'world');
		const map = await loadMapData('/saves/old');
		map.info = { name: 'old', minecraftVersion: '26.3' };
		await saveMapData('/saves/old', map);
		await installWorld('/saves/old');
		const format = (path: string) => JSON.parse(strFromU8(state.files.get(path)!)).pack.min_format;
		expect(format('/saves/old/datapacks/mapcraft/pack.mcmeta')).toEqual([121, 0]);
		expect(format('/saves/old/datapacks/mapcraft-data/pack.mcmeta')).toEqual([121, 0]);
		expect(format('/packs/Mapcraft_old/pack.mcmeta')).toEqual([97, 1]);
		await retargetWorld('/saves/old', '26.4');
		expect((await loadMapData('/saves/old')).info).toEqual({ name: 'old', minecraftVersion: '26.4' });
		expect(format('/saves/old/datapacks/mapcraft/pack.mcmeta')).toEqual([129, 0]);
		expect(format('/saves/old/datapacks/mapcraft-data/pack.mcmeta')).toEqual([129, 0]);
		expect(format('/packs/Mapcraft_old/pack.mcmeta')).toEqual([104, 0]);
		// an editor saving the copy it loaded before the change keeps the new version
		await saveMapData('/saves/old', map);
		expect((await loadMapData('/saves/old')).info?.minecraftVersion).toBe('26.4');
		await expect(retargetWorld('/saves/old', '1.20')).rejects.toThrow(/not supported/);
	});
	it('refuses a map that targets an unsupported version before writing anything', async () => {
		const map = await loadMapData('/saves/map');
		set('/saves/map/mapcraft.yaml', stringifyMap({ ...map, info: { name: 'map', minecraftVersion: '1.20' } }));
		state.writes = 0;
		await expect(installWorld('/saves/map')).rejects.toThrow(/targets Minecraft 1\.20/);
		expect(state.writes).toBe(0);
	});
	it('refuses broken YAML, v1 maps and a map named like the default pack before writing anything', async () => {
		set('/saves/map/mapcraft.yaml', 'version: 3');
		await expect(installWorld('/saves/map')).rejects.toThrow(/line/);
		expect(state.writes).toBe(0);
		set('/saves/map/mapcraft.yaml', 'version: 1'); set('/saves/map/mapcraft.db', 'v1');
		await expect(installWorld('/saves/map')).rejects.toThrow(/v1/);
		set('/saves/2.0.0/level.dat', 'world');
		await expect(installWorld('/saves/2.0.0', true)).rejects.toThrow(/cannot be named/);
		expect(state.writes).toBe(0);
	});
	it('rejects generated traversal paths before saving YAML or wiping output', async () => {
		const map = await loadMapData('/saves/map'); map.recipes.push({ name: '../../escape', data: {} });
		await expect(saveMapData('/saves/map', map)).rejects.toThrow(/Invalid generated file path/);
		expect(state.writes).toBe(0);
	});
	it('streams resources and world into an archive without editor or destination files', async () => {
		set('/packs/Mapcraft_map/assets/mapcraft/sounds/theme.ogg', 'music'); set('/saves/map/map.zip', 'old archive');
		await exportWorld('/saves/map', '/saves/map/map.zip');
		const files = unzipSync(state.files.get('/saves/map/map.zip')!);
		expect(Object.keys(files)).toContain('level.dat'); expect(Object.keys(files)).not.toContain('mapcraft.yaml'); expect(Object.keys(files)).not.toContain('map.zip');
		// resources.zip is the map pack alone: the editor-only default pack stays out.
		const resources = unzipSync(files['resources.zip']);
		expect(strFromU8(resources['assets/mapcraft/sounds/theme.ogg'])).toBe('music');
		expect(Object.keys(resources)).not.toContain('assets/minecraft/lang/en_us.json');
		expect(JSON.parse(strFromU8(resources['pack.mcmeta'])).pack.description).toBe('Mapcraft map resources');
		expect([...state.files.keys()].some((p) => p.endsWith('.tmp'))).toBe(false);
		expect(state.closed).toBe(state.opened);
	});
	it('keeps the previous export and closes files when reading fails', async () => {
		set('/out/map.zip', 'previous valid archive'); state.failRead = '/saves/map/level.dat';
		await expect(exportWorld('/saves/map', '/out/map.zip')).rejects.toThrow(/simulated read failure/);
		expect(strFromU8(state.files.get('/out/map.zip')!)).toBe('previous valid archive');
		expect([...state.files.keys()].some((p) => p.endsWith('.tmp'))).toBe(false);
		expect(state.closed).toBe(state.opened);
	});
	it('refuses to overwrite world source files', async () => {
		await expect(exportWorld('/saves/map', '/saves/map/level.dat')).rejects.toThrow(/map.zip/);
		expect(state.writes).toBe(0);
	});
});

