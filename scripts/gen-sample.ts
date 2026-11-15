// Generator contract: each editor adds app/src/core/gen/<editor>.ts exporting
// generate(map: MapData): { datapack?: Record<string, string | Uint8Array>; resourcepack?: Record<string, string | Uint8Array> }
// with paths relative to the map-data datapack root / resource pack root; core files use relative imports
// with the .ts extension and only erasable TS syntax (no enums, no parameter properties), so Node runs them as is.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseMap } from '../app/src/core/mapFile.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cache', 'sample');
const reg = JSON.parse(readFileSync(join(root, 'app/src/core/data/registries.json'), 'utf8'));
const map = parseMap(readFileSync(join(root, 'tests/sample-map/mapcraft.yaml'), 'utf8'));

type Files = Record<string, string | Uint8Array>;
const merged: Record<'datapack' | 'resourcepack', Files> = {
	datapack: { 'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft sample', min_format: [reg.data_major, reg.data_minor], max_format: [reg.data_major, reg.data_minor] } }) },
	resourcepack: { 'pack.mcmeta': JSON.stringify({ pack: { description: 'Mapcraft sample', min_format: [reg.resource_major, reg.resource_minor], max_format: [reg.resource_major, reg.resource_minor] } }) },
};

for (const editor of ['trigger', 'music', 'cutscene', 'recipe', 'utility', 'advancement']) {
	const file = join(root, 'app/src/core/gen', `${editor}.ts`);
	if (!existsSync(file)) { console.log(`skip: ${editor}`); continue; }
	const res = (await import(pathToFileURL(file).href)).generate(map);
	for (const kind of ['datapack', 'resourcepack'] as const) {
		for (const [path, data] of Object.entries(res[kind] ?? {}) as [string, string | Uint8Array][]) {
			if (path in merged[kind]) throw new Error(`${kind} path written twice: ${path} (by ${editor})`);
			merged[kind][path] = data;
		}
	}
	console.log(`ok: ${editor}`);
}

rmSync(out, { recursive: true, force: true });
for (const [kind, files] of Object.entries(merged)) {
	for (const [path, data] of Object.entries(files)) {
		const dest = join(out, kind, path);
		mkdirSync(dirname(dest), { recursive: true });
		writeFileSync(dest, data);
	}
}
