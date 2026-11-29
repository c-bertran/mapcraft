import { strFromU8, unzipSync } from 'fflate';
import type { PackVersion } from './jar';

export type PackFiles = Record<string, Uint8Array | string>;

/** Map-relative folder of the default datapack (same as v1). */
export const DATAPACK_DIR = 'datapacks/mapcraft';
/** Editor tools pack: never exported (D9). */
export const EDITOR_DATAPACK_DIR = 'datapacks/mapcraft-editor';
/** Generated editor overlay data (D8), written by a later task; never exported. */
export const EDITOR_DATA_DIR = 'datapacks/mapcraft-editor-data';

/** resourcepacks/ folders: Mapcraft's default pack (shared by every map of one app version) and each map's own pack. */
export const defaultPackDir = (appVersion: string) => `Mapcraft_${appVersion}`;
export const mapPackDir = (mapName: string) => `Mapcraft_${mapName}`;

function unpack(zip: Uint8Array, prefix: string, formats: [number, number]): PackFiles {
  const out: PackFiles = {};
  for (const [name, bytes] of Object.entries(unzipSync(zip))) {
    if (!name.endsWith('/')) out[prefix + name] = bytes;
  }
  const meta = `${prefix}pack.mcmeta`;
  const raw = out[meta];
  if (!(raw instanceof Uint8Array)) throw new Error(`pack.mcmeta missing in zip (${prefix || 'resourcepack'})`);
  const json = JSON.parse(strFromU8(raw));
  json.pack = { ...json.pack, min_format: formats, max_format: formats };
  delete json.pack.pack_format;
  delete json.pack.supported_formats;
  out[meta] = JSON.stringify(json, null, '\t');
  return out;
}

/**
 * Pure: files to write for the default packs (runtime and editor datapacks share `datapack`).
 * datapack: relative to the map folder; resourcepack: relative to the pack's own folder (env.resource/Mapcraft_<version>/).
 */
export function installPacks(datapackZip: Uint8Array, editorZip: Uint8Array, resourcepackZip: Uint8Array, v: PackVersion): { datapack: PackFiles; resourcepack: PackFiles } {
  return {
    datapack: {
      ...unpack(datapackZip, `${DATAPACK_DIR}/`, [v.data_major, v.data_minor]),
      ...unpack(editorZip, `${EDITOR_DATAPACK_DIR}/`, [v.data_major, v.data_minor]),
    },
    resourcepack: unpack(resourcepackZip, '', [v.resource_major, v.resource_minor]),
  };
}

/** Reads the embedded zips from the Tauri resource dir (dev: zipped from the repo by the dev server, see vite.config devPacks). Not unit tested. */
export async function loadEmbeddedPacks(): Promise<{ datapack: Uint8Array; editor: Uint8Array; resourcepack: Uint8Array }> {
	if (import.meta.env.DEV) {
		const get = async (zip: string) => {
			const r = await fetch(`/__packs/${zip}`);
			if (!r.ok) throw new Error(`Dev server: ${zip} ${r.status}`);
			return new Uint8Array(await r.arrayBuffer());
		};
		return { datapack: await get('datapack.zip'), editor: await get('datapack-editor.zip'), resourcepack: await get('resourcepack.zip') };
	}
  const { resolveResource } = await import('@tauri-apps/api/path');
  const { readFile } = await import('@tauri-apps/plugin-fs');
  return {
    datapack: await readFile(await resolveResource('resources/datapack.zip')),
    editor: await readFile(await resolveResource('resources/datapack-editor.zip')),
    resourcepack: await readFile(await resolveResource('resources/resourcepack.zip')),
  };
}
