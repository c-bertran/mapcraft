import { exists, mkdir, readDir, readTextFile, remove, rename, writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { loadMap, saveMap, parseMap, stringifyMap, type MapData } from './core/mapFile';
import { generate as zone } from './core/gen/zone';
import { generate as recipe } from './core/gen/recipe';
import { generate as cutscene } from './core/gen/cutscene';
import { generate as advancement, HIDE_VANILLA_FILTER } from './core/gen/advancement';
import { generate as sound } from './core/gen/sound';
import { generate as flow } from './core/gen/flow';
import { registriesOf } from './core/versions';
import { env } from './env';
import { mapPackDir, EDITOR_DATA_DIR } from './core/packs';

type Files = Record<string, string | Uint8Array>;
type Generator = (map: MapData) => { datapack?: Files; resourcepack?: Files; editor?: Files };

// Each generator owns folders of the data pack and `overlay/<editor>` of the editor pack: all wiped before every write.
// To add an editor: import its generate here and add `[generate, ['data/mapcraft-data/function/<editor>'], '<editor>']`.
const EDITOR_NS = 'data/mapcraft_editor_data/function/overlay';
const generators: [Generator, string[], string][] = [[zone, ['data/mapcraft-data/function/zone'], 'zone'], [recipe, ['data/mapcraft-data/recipe'], 'recipe'], [cutscene, ['data/mapcraft-data/function/cutscene'], 'cutscene'], [advancement, ['data/mapcraft-data/advancement', 'data/mapcraft-data/function/advancement'], 'advancement'], [sound, ['data/mapcraft-data/function/sound'], 'sound'], [flow, ['data/mapcraft-data/function/flow', 'data/mapcraft-data/tags/function/on'], 'flow']];

const OPTIONAL_RESOURCES = ['assets/minecraft/sounds.json', 'assets/mapcraft_map/lang/en_us.json'];

// Files the user edits by hand inside an owned folder: kept on wipe, never overwritten.
const userFile = (path: string) => /\/function\/(cutscene\/\d+\/(start|during|end|event\/\d+)|flow\/\d+\/user\/n\d+)\.mcfunction$/.test(path);

export async function loadMapData(mapDir: string): Promise<MapData> {
	try {
		return await loadMap(mapDir, { readTextFile, writeTextFile, rename });
	} catch (e) {
		if (await exists(`${mapDir}/mapcraft.yaml`)) throw e;
		return { version: 2, zones: [], cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [], advancements: [] };
	}
}

/** Deletes the files of `dir` this save did not write (`keep`: full paths); the user's own files stay. */
async function prune(dir: string, keep: Set<string>): Promise<void> {
	if (!(await exists(dir))) return;
	for (const e of await readDir(dir)) {
		const p = `${dir}/${e.name}`;
		if (e.isDirectory) await prune(p, keep);
		else if (!keep.has(p) && !userFile(p)) await remove(p);
	}
}

// Tags last: a reload in the middle of a save then finds every function a written tag names.
const tagsLast = (files: Files) => Object.entries(files).sort(([a], [b]) => Number(a.includes('/tags/')) - Number(b.includes('/tags/')));

async function put(root: string, files: Files): Promise<void> {
	for (const [path, data] of tagsLast(files)) {
		const dest = `${root}/${path}`;
		if (userFile(dest) && await exists(dest)) continue;
		await mkdir(dest.slice(0, dest.lastIndexOf('/')), { recursive: true });
		if (typeof data === 'string') await writeTextFile(dest, data);
		else await writeFile(dest, data);
	}
}

// Registered by the main layout: keeps this module free of Pinia (unit tests, Node).
let afterSave: (() => void) | undefined;
export const setAfterSave = (fn: (() => void) | undefined): void => { afterSave = fn; };

// Registered by history.ts: receives the on-disk state before it is overwritten.
let beforeSave: ((mapDir: string, prev: MapData, next: MapData) => void) | undefined;
export const setBeforeSave = (fn: typeof beforeSave): void => { beforeSave = fn; };

// One-shot "play in game" request: the next save writes it into the editor pack (run on the next load), the save after writes none.
// Target: the exact player name when it is a valid Minecraft name, else everyone in creative or spectator (the overlay's "editing" rule).
let request: { id: number, t: number, player?: string } | undefined;
export const queueRequest = (id: number, t: number, player?: string): void => { request = { id, t: Math.max(0, Math.round(t)), player: player && /^\w{3,16}$/.test(player.trim()) ? player.trim() : undefined }; };
export function requestFunction(r: typeof request, n: number): string {
	if (!r) return '# no request\n';
	const target = r.player ? `@a[name=${r.player}]` : '@a[gamemode=!survival,gamemode=!adventure]';
	const play = r.t > 0 ? `play_from {id:${r.id},t:${r.t}}` : `play {id:${r.id}}`;
	return `function mapcraft_editor:sync/request {n:${n},run:"execute as ${target} run function mapcraft:cutscene/${play}"}\n`;
}

// Version chosen in Options this session, per map: the editors save their own copy of the document,
// which may predate the change, and an undo must not bring the old version back either.
const targets = new Map<string, string>();

let pendingWrite: Promise<void> = Promise.resolve();
export function withMapDataLock<T>(fn: () => Promise<T>): Promise<T> {
	const result = pendingWrite.then(fn);
	pendingWrite = result.then(() => {}, () => {});
	return result;
}

export async function saveMapData(mapDir: string, data: MapData): Promise<void> {
	// Capture the caller's state before a later edit can mutate it while waiting.
	const snapshot = parseMap(stringifyMap(data));
	return withMapDataLock(() => saveMapDataUnlocked(mapDir, snapshot));
}

/** Makes the map target another Minecraft version and regenerates its packs for it. */
export async function setMapVersion(mapDir: string, version: string): Promise<void> {
	registriesOf(version); // throws on an unsupported version
	targets.set(mapDir, version);
	return withMapDataLock(async () => saveMapDataUnlocked(mapDir, await loadMapData(mapDir), false));
}

// Caller must hold withMapDataLock; undo uses this to restore without recording itself.
export async function saveMapDataUnlocked(mapDir: string, data: MapData, recordHistory = true): Promise<void> {
	// Validate the hand-editable document and all generated paths before changing files.
	data = parseMap(stringifyMap(data));
	const target = targets.get(mapDir);
	if (target) data.info = { name: data.info?.name ?? mapDir.split(/[\\/]/).pop()!, minecraftVersion: target };
	const reg = registriesOf(data.info?.minecraftVersion);
	const datapack: Files = {
		// hide_vanilla: a filter drops the vanilla advancement tabs (story, nether…), recipe unlocks stay
		'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft data', min_format: [reg.data_major, reg.data_minor], max_format: [reg.data_major, reg.data_minor] }, ...(data.advancement_settings?.hide_vanilla ? { filter: HIDE_VANILLA_FILTER } : {}) }),
	};
	const resourcepack: Files = {
		'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft map resources', min_format: [reg.resource_major, reg.resource_minor], max_format: [reg.resource_major, reg.resource_minor] } }),
	};
	const editor: Files = {
		'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft editor data', min_format: [reg.data_major, reg.data_minor], max_format: [reg.data_major, reg.data_minor] } }),
	};
	for (const [gen] of generators) {
		const out = gen(data);
		Object.assign(datapack, out.datapack);
		Object.assign(resourcepack, out.resourcepack);
		Object.assign(editor, out.editor);
	}
	for (const path of [...Object.keys(datapack), ...Object.keys(resourcepack), ...Object.keys(editor)]) {
		if (!path || /^[\\/]/.test(path) || path.split(/[\\/]/).some((part) => part === '..' || part.includes(':')))
			throw new Error(`Invalid generated file path: ${path}`);
	}
	// Written by the writer, never a generator; an empty list still loads on a server.
	const ticks = Object.keys(editor).flatMap((p) => p.match(/^data\/mapcraft_editor_data\/function\/overlay\/([^/]+)\/tick\.mcfunction$/)?.[1] ?? []);
	editor['data/minecraft/tags/function/tick.json'] = JSON.stringify({ replace: false, values: ticks.map((e) => `mapcraft_editor_data:overlay/${e}/tick`) });
	editor['data/mapcraft_editor_data/function/sync.mcfunction'] = `scoreboard objectives add MC_Sync dummy\nschedule function mapcraft_editor_data:request 1t replace\n`;
		// Scheduled one tick after the load so every runtime function exists; n = Unix seconds, strictly increasing for a person clicking.
		editor['data/mapcraft_editor_data/function/request.mcfunction'] = requestFunction(request, Math.floor(Date.now() / 1000));
		request = undefined;
	editor['data/minecraft/tags/function/load.json'] = JSON.stringify({ replace: false, values: ['mapcraft_editor_data:sync'] });
	const prev = beforeSave && recordHistory ? await loadMapData(mapDir) : undefined;
	await saveMap(mapDir, data, { readTextFile, writeTextFile, rename });
	if (prev) beforeSave?.(mapDir, prev, data);
	const root = `${mapDir}/datapacks/mapcraft-data`;
	const editorRoot = `${mapDir}/${EDITOR_DATA_DIR}`;
	// Written over the previous files, then the ones no longer generated go (tags first): the game, if it reloads meanwhile,
	// never sees a folder emptied for the rewrite (a tag naming a missing function fails whole, minecraft:tick included).
	await put(root, datapack);
	await put(editorRoot, editor);
	const keep = new Set([...Object.keys(datapack).map((p) => `${root}/${p}`), ...Object.keys(editor).map((p) => `${editorRoot}/${p}`)]);
	const owned = generators.flatMap(([, dirs, name]) => [...dirs.map((d) => `${root}/${d}`), `${editorRoot}/${EDITOR_NS}/${name}`]);
	for (const dir of owned.sort((a, b) => Number(b.includes('/tags/')) - Number(a.includes('/tags/')))) await prune(dir, keep);
	const resRoot = `${env.resource}/${mapPackDir(mapDir.split(/[\\/]/).pop()!)}`;
	await put(resRoot, resourcepack);
	// The resource pack also holds the user's sound files, so it is never wiped: drop the generated files a save no longer writes.
	for (const p of OPTIONAL_RESOURCES) if (!(p in resourcepack) && await exists(`${resRoot}/${p}`)) await remove(`${resRoot}/${p}`);
	afterSave?.();
}
