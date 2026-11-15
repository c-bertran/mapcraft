import { exists, mkdir, readFile, remove, rename, writeFile } from '@tauri-apps/plugin-fs';
import { parseBuffer } from 'music-metadata';
import { env } from '@/app/env';
import { mapPackDir } from '@/app/core/packs';

// The user's .ogg files live in the map's resource pack next to the generated sounds.json.
const root = (mapDir: string) => `${env.resource}/${mapPackDir(mapDir.split(/[\\/]/).pop()!)}/assets/mapcraft/sounds`;
// "mapcraft:music/village" -> "<root>/music/village.ogg"
const pathOf = (mapDir: string, name: string) => `${root(mapDir)}/${name.slice(name.indexOf(':') + 1)}.ogg`;

export async function addSoundFile(mapDir: string, music: string, file: File) {
	// Minecraft sound paths must be [a-z0-9/._-]
	const base = file.name.replace(/\.ogg$/i, '').toLowerCase().replace(/[^a-z0-9._-]/g, '_');
	const bytes = new Uint8Array(await file.arrayBuffer());
	await mkdir(`${root(mapDir)}/${music}`, { recursive: true });
	await writeFile(pathOf(mapDir, `${music}/${base}`), bytes);
	const { format } = await parseBuffer(bytes);
	return { name: `mapcraft:${music}/${base}`, duration: format.duration ?? 0 };
}

export async function removeSoundFile(mapDir: string, name: string) {
	if (name && await exists(pathOf(mapDir, name))) await remove(pathOf(mapDir, name));
}

export async function renameMusicDir(mapDir: string, from: string, to: string) {
	if (await exists(`${root(mapDir)}/${from}`)) await rename(`${root(mapDir)}/${from}`, `${root(mapDir)}/${to}`);
}

export async function removeMusicDir(mapDir: string, music: string) {
	if (await exists(`${root(mapDir)}/${music}`)) await remove(`${root(mapDir)}/${music}`, { recursive: true });
}

// Blob URL (no asset-protocol scope needed); the caller revokes it.
export async function soundUrl(mapDir: string, name: string): Promise<string | undefined> {
	if (!name || !(await exists(pathOf(mapDir, name)))) return undefined;
	return URL.createObjectURL(new Blob([await readFile(pathOf(mapDir, name))], { type: 'audio/ogg' }));
}
