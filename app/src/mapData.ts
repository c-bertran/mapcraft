import { exists, mkdir, readDir, readTextFile, remove, rename, writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { loadMap, saveMap, parseMap, stringifyMap, type MapData } from './core/mapFile';
import { generate as trigger } from './core/gen/trigger';
import { generate as recipe } from './core/gen/recipe';
import { generate as cutscene } from './core/gen/cutscene';
import { generate as advancement } from './core/gen/advancement';
import { generate as music } from './core/gen/music';
import reg from './core/data/registries.json';
import { env } from './env';
import { mapPackDir } from './core/packs';

type Files = Record<string, string | Uint8Array>;
type Generator = (map: MapData) => { datapack?: Files; resourcepack?: Files };

// Each generator owns one folder of the data pack: it is wiped before every write.
// To add an editor: import its generate here and add `[generate, 'data/mapcraft-data/function/<editor>']`.
const generators: [Generator, string][] = [[trigger, 'data/mapcraft-data/function/trigger'], [recipe, 'data/mapcraft-data/recipe'], [cutscene, 'data/mapcraft-data/function/cutscene'], [advancement, 'data/mapcraft-data/advancement'], [music, 'data/mapcraft-data/function/music']];

// Files the user edits by hand inside an owned folder: kept on wipe, never overwritten.
const userFile = (path: string) => /\/function\/(trigger\/\d+\/execute|cutscene\/\d+\/(start|during|end))\.mcfunction$/.test(path);

export async function loadMapData(mapDir: string): Promise<MapData> {
	try {
		return await loadMap(mapDir, { readTextFile, writeTextFile, rename });
	} catch (e) {
		if (await exists(`${mapDir}/mapcraft.yaml`)) throw e;
		return { version: 1, triggers: [], cutscenes: [], music: [], recipes: [], advancements: [] };
	}
}

async function wipe(dir: string): Promise<void> {
	if (!(await exists(dir))) return;
	for (const e of await readDir(dir)) {
		const p = `${dir}/${e.name}`;
		if (e.isDirectory) await wipe(p);
		else if (!userFile(p)) await remove(p);
	}
}

async function put(root: string, files: Files): Promise<void> {
	for (const [path, data] of Object.entries(files)) {
		const dest = `${root}/${path}`;
		if (userFile(dest) && await exists(dest)) continue;
		await mkdir(dest.slice(0, dest.lastIndexOf('/')), { recursive: true });
		if (typeof data === 'string') await writeTextFile(dest, data);
		else await writeFile(dest, data);
	}
}

export async function saveMapData(mapDir: string, data: MapData): Promise<void> {
	// Validate the hand-editable document and all generated paths before changing files.
	data = parseMap(stringifyMap(data));
	const datapack: Files = {
		'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft data', min_format: [reg.data_major, reg.data_minor], max_format: [reg.data_major, reg.data_minor] } }),
	};
	const resourcepack: Files = {
		'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft map resources', min_format: [reg.resource_major, reg.resource_minor], max_format: [reg.resource_major, reg.resource_minor] } }),
	};
	for (const [gen] of generators) {
		const out = gen(data);
		Object.assign(datapack, out.datapack);
		Object.assign(resourcepack, out.resourcepack);
	}
	for (const path of [...Object.keys(datapack), ...Object.keys(resourcepack)]) {
		if (!path || /^[\\/]/.test(path) || path.split(/[\\/]/).some((part) => part === '..' || part.includes(':')))
			throw new Error(`Invalid generated file path: ${path}`);
	}
	await saveMap(mapDir, data, { readTextFile, writeTextFile, rename });
	const root = `${mapDir}/datapacks/mapcraft-data`;
	for (const [, dir] of generators) await wipe(`${root}/${dir}`);
	await put(root, datapack);
	await put(`${env.resource}/${mapPackDir(mapDir.split(/[\\/]/).pop()!)}`, resourcepack);
}
