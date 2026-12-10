import { readFile, stat } from '@tauri-apps/plugin-fs';
import { activeVersion } from '@/app/core/versions';
import { env } from '@/app/env';
import { worldClient, type WorldClient } from './client';

/** The world worker of the open panel, reading files through Tauri. */
export function tauriWorld(): WorldClient {
	const v = activeVersion();
	return worldClient({
		stat: async (path) => { try { const info = await stat(path); return { size: info.size, mtime: info.mtime?.getTime() ?? 0 }; } catch { return undefined; } },
		read: (path) => readFile(path),
	}, { path: `${env.game}/versions/${v}/${v}.jar`, version: v });
}
