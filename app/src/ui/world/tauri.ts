import { readFile, stat } from '@tauri-apps/plugin-fs';
import { activeVersion, registriesOf } from '@/app/core/versions';
import { env } from '@/app/env';
import { worldClient, type WorldClient } from './client';

export function tauriWorld(): WorldClient {
	const v = activeVersion();
	return worldClient({
		stat: async (path) => {
			try {
				const info = await stat(path);
				return { size: info.size, mtime: info.mtime?.getTime() ?? 0 };
			} catch {
				return undefined;
			}
		},
		read: (path) => readFile(path),
	}, { path: `${env.game}/versions/${v}/${v}.jar`, version: v, defaults: registriesOf(v).block_defaults });
}
