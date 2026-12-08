import { exists, mkdir, readDir, readFile, remove, writeFile } from '@tauri-apps/plugin-fs';
import { strToU8 } from 'fflate';
import { listMaps, type MapItem, type SaveEntry } from './core/maps';
import { DATAPACK_DIR, EDITOR_DATAPACK_DIR, defaultPackDir, installPacks, loadEmbeddedPacks, mapPackDir, type PackFiles } from './core/packs';
import { exportWorldTauri } from './core/export';
import { LATEST_VERSION, SUPPORTED_VERSIONS, isSupportedVersion, registriesOf } from './core/versions';
import { loadMapData, saveMapData, setMapVersion } from './mapData';
import { env } from './env';
import { resolve } from '@tauri-apps/api/path';

export async function listWorlds(dir: string): Promise<MapItem[]> {
	const entries = await Promise.all((await readDir(dir)).map(async (entry): Promise<SaveEntry> => {
		const base = `${dir}/${entry.name}`;
		let icon: string | false = false;
		if (entry.isDirectory && await exists(`${base}/icon.png`)) {
			const bytes = await readFile(`${base}/icon.png`);
			let binary = '';
			for (const byte of bytes) binary += String.fromCharCode(byte);
			icon = `data:image/png;base64,${btoa(binary)}`;
		}
		return { name: entry.name, isDirectory: entry.isDirectory, hasLevelDat: entry.isDirectory && await exists(`${base}/level.dat`), icon };
	}));
	return listMaps(dir, entries);
}

async function put(root: string, files: PackFiles): Promise<void> {
	for (const [path, content] of Object.entries(files)) {
		if (!path || path.split(/[\\/]/).some((part) => part === '..' || part.includes(':')) || /^[\\/]/.test(path))
			throw new Error(`Invalid pack path: ${path}`);
		const dest = `${root}/${path}`;
		await mkdir(dest.slice(0, dest.lastIndexOf('/')), { recursive: true });
		await writeFile(dest, typeof content === 'string' ? strToU8(content) : content);
	}
}

const mapName = (worldDir: string) => worldDir.replace(/[\\/]+$/, '').split(/[\\/]/).pop()!;

export type InstallWorldStage = 'checking' | 'readingMap' | 'loadingPacks' | 'preparingPacks' | 'installingDatapacks' | 'installingResources' | 'generatingMap';
type InstallWorldProgress = (stage: InstallWorldStage) => void | Promise<void>;

/** reset: wipe Mapcraft's default data packs and resource pack first; mapcraft-data and the map's resource pack are kept. */
export async function installWorld(worldDir: string, reset = false, onProgress?: InstallWorldProgress): Promise<void> {
	await onProgress?.('checking');
	if (!(await exists(`${worldDir}/level.dat`))) throw new Error('This folder is not a Minecraft world (level.dat is missing).');
	if (await exists(`${worldDir}/mapcraft.db`))
		throw new Error('This is a Mapcraft v1 map. Open it with Mapcraft v1; v2 does not migrate old maps.');
	await onProgress?.('readingMap');
	const data = await loadMapData(worldDir);
	if (data.info?.minecraftVersion && !isSupportedVersion(data.info.minecraftVersion))
		throw new Error(`This map targets Minecraft ${data.info.minecraftVersion}; Mapcraft supports ${SUPPORTED_VERSIONS.join(', ')}.`);
	const name = mapName(worldDir);
	data.info ??= { name, minecraftVersion: LATEST_VERSION };
	await onProgress?.('loadingPacks');
	const embedded = await loadEmbeddedPacks();
	await onProgress?.('preparingPacks');
	const packs = installPacks(embedded.datapack, embedded.editor, embedded.resourcepack, registriesOf(data.info.minecraftVersion));
	if (mapPackDir(name) === defaultPackDir(env.version))
		throw new Error(`A map cannot be named ${env.version}: its resource pack would replace Mapcraft's default one.`);
	const resource = `${env.resource}/${defaultPackDir(env.version)}`;
	if (reset)
		for (const dir of [`${worldDir}/${DATAPACK_DIR}`, `${worldDir}/${EDITOR_DATAPACK_DIR}`, resource])
			if (await exists(dir)) await remove(dir, { recursive: true });
	await onProgress?.('installingDatapacks');
	await put(worldDir, packs.datapack);
	await onProgress?.('installingResources');
	await put(resource, packs.resourcepack);
	await onProgress?.('generatingMap');
	await saveMapData(worldDir, data);
}

/** Options: the map now targets another Minecraft version; its packs are rewritten with that version's formats. */
export async function retargetWorld(worldDir: string, version: string): Promise<void> {
	await setMapVersion(worldDir, version);
	await installWorld(worldDir);
}

export async function exportWorld(worldDir: string, outPath: string): Promise<void> {
	if (!worldDir) throw new Error('Open a map before exporting.');
	// The destination must not overwrite any source file, including level.dat or mapcraft.yaml.
	const normalized = (path: string) => path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
	const world = normalized(await resolve(worldDir)), output = normalized(await resolve(outPath));
	if (output.startsWith(`${world}/`) && output !== `${world}/map.zip`)
		throw new Error('Inside the world folder, export must be named map.zip.');
	await installWorld(worldDir);
	// The default pack only serves the editor: the exported map ships its own pack alone.
	await exportWorldTauri(`${env.resource}/${mapPackDir(mapName(worldDir))}`, `${worldDir}/resources.zip`);
	await exportWorldTauri(worldDir, outPath);
}
