import { strFromU8, unzipSync } from 'fflate';

export type PackFiles = Record<string, Uint8Array | string>;
export type PackVersion = Record<'data_major' | 'data_minor' | 'resource_major' | 'resource_minor', number>;

export const DATAPACK_DIR = 'datapacks/mapcraft';
export const EDITOR_DATAPACK_DIR = 'datapacks/mapcraft-editor';
export const EDITOR_DATA_DIR = 'datapacks/mapcraft-editor-data';

export const defaultPackDir = (appVersion: string) => `Mapcraft_${appVersion}`;
export const mapPackDir = (mapName: string) => `Mapcraft_${mapName}`;

function unpack(zip: Uint8Array, prefix: string, formats: [number, number]): PackFiles {
	const out: PackFiles = {};
	for (const [name, bytes] of Object.entries(unzipSync(zip))) {
		if (!name.endsWith('/')) {
			out[prefix + name] = bytes;
		}
	}
	const meta = `${prefix}pack.mcmeta`;
	const raw = out[meta];
	if (!(raw instanceof Uint8Array)) {
		throw new Error(`pack.mcmeta missing in zip (${prefix || 'resourcepack'})`);
	}
	const json = JSON.parse(strFromU8(raw));
	json.pack = { ...json.pack, min_format: formats, max_format: formats };
	delete json.pack.pack_format;
	delete json.pack.supported_formats;
	out[meta] = JSON.stringify(json, null, '\t');
	return out;
}

export function installPacks(datapackZip: Uint8Array, editorZip: Uint8Array, resourcepackZip: Uint8Array, v: PackVersion) {
	const data: [number, number] = [v.data_major, v.data_minor];
	return {
		datapack: {
			...unpack(datapackZip, `${DATAPACK_DIR}/`, data),
			...unpack(editorZip, `${EDITOR_DATAPACK_DIR}/`, data),
		},
		resourcepack: unpack(resourcepackZip, '', [v.resource_major, v.resource_minor]),
	};
}

const ZIPS = { datapack: 'datapack', editor: 'datapack-editor', resourcepack: 'resourcepack' } as const;

export async function loadEmbeddedPacks(): Promise<Record<keyof typeof ZIPS, Uint8Array>> {
	let load: (zip: string) => Promise<Uint8Array>;
	if (import.meta.env.DEV) {
		load = async (zip) => {
			const response = await fetch(`/__packs/${zip}.zip`);
			if (!response.ok) {
				throw new Error(`Dev server: ${zip}.zip ${response.status}`);
			}
			return new Uint8Array(await response.arrayBuffer());
		};
	} else {
		const { resolveResource } = await import('@tauri-apps/api/path');
		const { readFile } = await import('@tauri-apps/plugin-fs');
		load = async (zip) => readFile(await resolveResource(`resources/${zip}.zip`));
	}
	return {
		datapack: await load(ZIPS.datapack),
		editor: await load(ZIPS.editor),
		resourcepack: await load(ZIPS.resourcepack),
	};
}
