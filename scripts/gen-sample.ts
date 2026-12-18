// Generator contract: each editor adds app/src/core/gen/<editor>.ts exporting
// generate(map: MapData): { datapack?: Record<string, string | Uint8Array>; resourcepack?: Record<...>; editor?: Record<...> }
// editor = files of the editor pack (namespace mapcraft_editor_data), written to .cache/sample/editor-datapack
// with paths relative to the map-data datapack root / resource pack root; core files use relative imports
// with the .ts extension and only erasable TS syntax (no enums, no parameter properties), so Node runs them as is.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseMap } from '../app/src/core/mapFile.ts';
import { registriesOf } from '../app/src/core/versions.ts';
import { HIDE_VANILLA_FILTER } from '../app/src/core/gen/advancement.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cache', 'sample');
const map = parseMap(readFileSync(join(root, 'tests/sample-map/mapcraft.yaml'), 'utf8'));
// MC_VERSION=<v> generates for another supported version than the sample's; boot-test it with --version <the same>
if (process.env.MC_VERSION) map.info = { name: map.info?.name ?? 'sample', minecraftVersion: process.env.MC_VERSION };
const reg = registriesOf(map.info?.minecraftVersion);

type Files = Record<string, string | Uint8Array>;
const merged: Record<'datapack' | 'resourcepack' | 'editor', Files> = {
	datapack: { 'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft sample', min_format: [reg.data_major, reg.data_minor], max_format: [reg.data_major, reg.data_minor] }, ...(map.advancement_settings?.hide_vanilla ? { filter: HIDE_VANILLA_FILTER } : {}) }) },
	editor: { 'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft sample editor', min_format: [reg.data_major, reg.data_minor], max_format: [reg.data_major, reg.data_minor] } }) },
	resourcepack: { 'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft sample', min_format: [reg.resource_major, reg.resource_minor], max_format: [reg.resource_major, reg.resource_minor] } }) },
};

for (const editor of ['zone', 'sound', 'cutscene', 'recipe', 'utility', 'advancement', 'flow', 'npc']) {
	const file = join(root, 'app/src/core/gen', `${editor}.ts`);
	if (!existsSync(file)) { console.log(`skip: ${editor}`); continue; }
	const res = (await import(pathToFileURL(file).href)).generate(map);
	for (const kind of ['datapack', 'resourcepack', 'editor'] as const) {
		for (const [path, data] of Object.entries(res[kind] ?? {}) as [string, string | Uint8Array][]) {
			if (path in merged[kind]) throw new Error(`${kind} path written twice: ${path} (by ${editor})`);
			merged[kind][path] = data;
		}
	}
	console.log(`ok: ${editor}`);
}

// Same rule as the writer (app/src/mapData.ts): the tick tag lists every overlay tick function.
const ticks = Object.keys(merged.editor).flatMap((p) => p.match(/^data\/mapcraft_editor_data\/function\/overlay\/([^/]+)\/tick\.mcfunction$/)?.[1] ?? []);
merged.editor['data/minecraft/tags/function/tick.json'] = JSON.stringify({ replace: false, values: ticks.map((e) => `mapcraft_editor_data:overlay/${e}/tick`) });

rmSync(out, { recursive: true, force: true });
for (const [kind, files] of Object.entries(merged)) {
	for (const [path, data] of Object.entries(files)) {
		const dest = join(out, kind === 'editor' ? 'editor-datapack' : kind, path);
		mkdirSync(dirname(dest), { recursive: true });
		writeFileSync(dest, data);
	}
}
