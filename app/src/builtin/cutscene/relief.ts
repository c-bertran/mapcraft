import { readFile, stat } from '@tauri-apps/plugin-fs';
import registries from '@/app/core/data/registries.json';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import { chunksNear } from '@/app/core/world/scene';
import { env } from '@/app/env';
import type { Cutscene } from './interface';
import { worldClient, type WorldClient } from './world/client';

/** Blocks of terrain kept on each side of the camera and actor paths in the 2D view. */
export const CORRIDOR = 48;

/** Chunks along the camera and actor paths: the cost follows the path length, not its bounding box. */
export function corridor(cutscene: Cutscene): number[][] {
	const points = [...cutscene.camera.keys, ...cutscene.actors.flatMap((actor) => actor.keys)].map((key) => [key.x, key.z]);
	if (cutscene.camera.keys.length) for (const pose of frames(cutscene)) points.push([pose[0], pose[2]]);
	for (const actor of cutscene.actors) {
		if (actor.keys.length < 2) continue;
		const ks = prepare(actor.keys);
		for (let i = Math.round(ks[0].t * 20); i <= Math.round(ks.at(-1)!.t * 20); i++) { const p = sample(ks, i / 20, false); points.push([p[0], p[2]]); }
	}
	return chunksNear(points, CORRIDOR);
}

/** The world worker of the open cutscene panel, reading files through Tauri. */
export function tauriWorld(): WorldClient {
	return worldClient({
		stat: async (path) => { try { const info = await stat(path); return { size: info.size, mtime: info.mtime?.getTime() ?? 0 }; } catch { return undefined; } },
		read: (path) => readFile(path),
	}, { path: `${env.game}/versions/${registries.version}/${registries.version}.jar`, version: registries.version });
}
