import { exists, mkdir, readDir, readTextFile, remove, rename, writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { loadMap, saveMap, parseMap, stringifyMap, type MapData } from './core/mapFile';
import { generate as zone } from './core/gen/zone';
import { generate as recipe } from './core/gen/recipe';
import { generate as cutscene } from './core/gen/cutscene';
import { generate as advancement, HIDE_VANILLA_FILTER } from './core/gen/advancement';
import { generate as sound } from './core/gen/sound';
import { generate as flow } from './core/gen/flow';
import { generate as npc } from './core/gen/npc';
import { registriesOf } from './core/versions';
import { env } from './env';
import { mapPackDir, EDITOR_DATA_DIR } from './core/packs';

type Files = Record<string, string | Uint8Array>;
type Generator = (map: MapData) => { datapack?: Files; resourcepack?: Files; editor?: Files };

const EDITOR_NS = 'data/mapcraft-editor-data/function/overlay';
const DATA = 'data/mapcraft-data/';
const generators: [Generator, string[], string][] = [
	[zone, [`${DATA}function/zone`], 'zone'],
	[recipe, [`${DATA}recipe`], 'recipe'],
	[cutscene, [`${DATA}function/cutscene`], 'cutscene'],
	[advancement, [`${DATA}advancement`, `${DATA}function/advancement`, 'data/minecraft/advancement'], 'advancement'],
	[sound, [`${DATA}function/sound`, `${DATA}jukebox_song`], 'sound'],
	[flow, [`${DATA}function/flow`, `${DATA}tags/function/on`], 'flow'],
	[npc, [`${DATA}function/npc`], 'npc'],
];

const OPTIONAL_RESOURCES = ['assets/minecraft/sounds.json', 'assets/mapcraft_map/lang/en_us.json'];

const userFile = (path: string) =>
	/\/function\/(cutscene\/\d+\/(start|during|end|event\/\d+)|flow\/\d+\/user\/n\d+)\.mcfunction$/.test(path);

const mcmeta = (description: string, major: number, minor: number, extra?: object) =>
	JSON.stringify({ pack: { description, min_format: [major, minor], max_format: [major, minor] }, ...extra });

const lastName = (dir: string) => dir.split(/[\\/]/).pop()!;

export async function loadMapData(mapDir: string): Promise<MapData> {
	try {
		return await loadMap(mapDir, { readTextFile, writeTextFile, rename });
	} catch (e) {
		if (await exists(`${mapDir}/mapcraft.yaml`)) throw e;
		return {
			version: 2,
			zones: [],
			cutscenes: [],
			sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] },
			recipes: [],
			advancements: [],
		};
	}
}

async function prune(dir: string, keep: Set<string>): Promise<void> {
	if (!(await exists(dir))) return;
	for (const e of await readDir(dir)) {
		const p = `${dir}/${e.name}`;
		if (e.isDirectory) await prune(p, keep);
		else if (!keep.has(p) && !userFile(p)) await remove(p);
	}
}

const isTag = (path: string) => Number(path.includes('/tags/'));
const tagsLast = (files: Files) => Object.entries(files).sort(([a], [b]) => isTag(a) - isTag(b));

async function put(root: string, files: Files): Promise<void> {
	for (const [path, data] of tagsLast(files)) {
		const dest = `${root}/${path}`;
		if (userFile(dest) && await exists(dest)) continue;
		await mkdir(dest.slice(0, dest.lastIndexOf('/')), { recursive: true });
		if (typeof data === 'string') await writeTextFile(dest, data);
		else await writeFile(dest, data);
	}
}

let afterSave: (() => void) | undefined;
export const setAfterSave = (fn: (() => void) | undefined): void => {
	afterSave = fn;
};

let beforeSave: ((mapDir: string, prev: MapData, next: MapData) => void) | undefined;
export const setBeforeSave = (fn: typeof beforeSave): void => {
	beforeSave = fn;
};

let request: { id: number; t: number; player?: string } | undefined;
export const queueRequest = (id: number, t: number, player?: string): void => {
	request = {
		id,
		t: Math.max(0, Math.round(t)),
		player: player && /^\w{3,16}$/.test(player.trim()) ? player.trim() : undefined,
	};
};

function requestFunction(n: number): string {
	if (!request) return '# no request\n';
	const { id, t, player } = request;
	const target = player ? `@a[name=${player}]` : '@a[gamemode=!survival,gamemode=!adventure]';
	const play = t > 0 ? `play_from {id:${id},t:${t}}` : `play {id:${id}}`;
	return `function mapcraft-editor:sync/request {n:${n},run:"execute as ${target} run function mapcraft:cutscene/${play}"}\n`;
}

const targets = new Map<string, string>();

let pendingWrite: Promise<void> = Promise.resolve();
export function withMapDataLock<T>(fn: () => Promise<T>): Promise<T> {
	const result = pendingWrite.then(fn);
	pendingWrite = result.then(() => {}, () => {});
	return result;
}

export async function saveMapData(mapDir: string, data: MapData): Promise<void> {
	const snapshot = parseMap(stringifyMap(data));
	return withMapDataLock(() => saveMapDataUnlocked(mapDir, snapshot));
}

export async function setMapVersion(mapDir: string, version: string): Promise<void> {
	registriesOf(version); // throws on an unsupported version
	targets.set(mapDir, version);
	return withMapDataLock(async () => saveMapDataUnlocked(mapDir, await loadMapData(mapDir), false));
}

export async function saveMapDataUnlocked(mapDir: string, data: MapData, recordHistory = true): Promise<void> {
	data = parseMap(stringifyMap(data));
	const target = targets.get(mapDir);
	if (target) data.info = { name: data.info?.name ?? lastName(mapDir), minecraftVersion: target };
	const reg = registriesOf(data.info?.minecraftVersion);
	const datapack: Files = {
		'pack.mcmeta': mcmeta(
			'Mapcraft data',
			reg.data_major,
			reg.data_minor,
			data.advancement_settings?.hide_vanilla ? { filter: HIDE_VANILLA_FILTER } : undefined,
		),
	};
	const resourcepack: Files = {
		'pack.mcmeta': mcmeta('Mapcraft map resources', reg.resource_major, reg.resource_minor),
	};
	const editor: Files = {
		'pack.mcmeta': mcmeta('Mapcraft editor data', reg.data_major, reg.data_minor),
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
	const ticks = Object.keys(editor).flatMap(
		(p) => p.match(/^data\/mapcraft-editor-data\/function\/overlay\/([^/]+)\/tick\.mcfunction$/)?.[1] ?? [],
	);
	editor['data/minecraft/tags/function/tick.json'] = JSON.stringify({
		replace: false,
		values: ticks.map((e) => `mapcraft-editor-data:overlay/${e}/tick`),
	});
	editor['data/mapcraft-editor-data/function/sync.mcfunction'] =
		'scoreboard objectives add MC_Sync dummy\nschedule function mapcraft-editor-data:request 1t replace\n';
	editor['data/mapcraft-editor-data/function/request.mcfunction'] = requestFunction(Math.floor(Date.now() / 1000));
	request = undefined;
	editor['data/minecraft/tags/function/load.json'] = JSON.stringify({
		replace: false,
		values: ['mapcraft-editor-data:sync'],
	});
	const prev = beforeSave && recordHistory ? await loadMapData(mapDir) : undefined;
	await saveMap(mapDir, data, { readTextFile, writeTextFile, rename });
	if (prev) beforeSave?.(mapDir, prev, data);
	const root = `${mapDir}/datapacks/mapcraft-data`;
	const editorRoot = `${mapDir}/${EDITOR_DATA_DIR}`;
	await put(root, datapack);
	await put(editorRoot, editor);
	const keep = new Set([
		...Object.keys(datapack).map((p) => `${root}/${p}`),
		...Object.keys(editor).map((p) => `${editorRoot}/${p}`),
	]);
	const owned = generators.flatMap(([, dirs, name]) => [
		...dirs.map((d) => `${root}/${d}`),
		`${editorRoot}/${EDITOR_NS}/${name}`,
	]);
	for (const dir of owned.sort((a, b) => isTag(b) - isTag(a))) await prune(dir, keep);
	const resRoot = `${env.resource}/${mapPackDir(lastName(mapDir))}`;
	await put(resRoot, resourcepack);
	for (const p of OPTIONAL_RESOURCES) {
		if (!(p in resourcepack) && (await exists(`${resRoot}/${p}`))) await remove(`${resRoot}/${p}`);
	}
	afterSave?.();
}
