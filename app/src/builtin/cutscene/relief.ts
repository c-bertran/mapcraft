import { readFile, stat } from '@tauri-apps/plugin-fs';
import registries from '@/app/core/data/registries.json';
import { env } from '@/app/env';
import type { Cutscene } from './interface';
import { worldClient, type WorldClient } from './world/client';

type Area = { x0: number; z0: number; x1: number; z1: number; capped: boolean };

export function reliefArea(cutscene: Cutscene): Area | undefined {
	const keys = [...cutscene.camera.keys, ...cutscene.actors.flatMap((actor) => actor.keys)];
	if (!keys.length) return;
	const xs = keys.map((key) => key.x), zs = keys.map((key) => key.z);
	let x0 = Math.floor(Math.min(...xs)) - 32, x1 = Math.ceil(Math.max(...xs)) + 32;
	let z0 = Math.floor(Math.min(...zs)) - 32, z1 = Math.ceil(Math.max(...zs)) + 32;
	const capped = x1 - x0 + 1 > 512 || z1 - z0 + 1 > 512;
	if (x1 - x0 + 1 > 512) { x0 = Math.floor((x0 + x1 - 511) / 2); x1 = x0 + 511; }
	if (z1 - z0 + 1 > 512) { z0 = Math.floor((z0 + z1 - 511) / 2); z1 = z0 + 511; }
	return { x0, z0, x1, z1, capped };
}

/** The world worker of the open cutscene panel, reading files through Tauri. */
export function tauriWorld(): WorldClient {
	return worldClient({
		stat: async (path) => { try { const info = await stat(path); return { size: info.size, mtime: info.mtime?.getTime() ?? 0 }; } catch { return undefined; } },
		read: (path) => readFile(path),
	}, { path: `${env.game}/versions/${registries.version}/${registries.version}.jar`, version: registries.version });
}
