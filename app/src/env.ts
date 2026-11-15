import { appLogDir, appDataDir, dataDir, homeDir, resourceDir, sep, tempDir } from '@tauri-apps/api/path';
import { getVersion } from '@tauri-apps/api/app';
import { platform } from '@tauri-apps/plugin-os';

// `.minecraft` folder per OS. `data` is the OS roaming data dir (%APPDATA% on Windows, ~/Library/Application Support on macOS).
export const gameDir = (os: string, home: string, data: string, s: string): string => {
	const join = (...p: string[]) => p.join(s);
	switch (os) {
	case 'windows':
		return join(data, '.minecraft');
	case 'macos':
		return join(data, 'minecraft');
	default:
		return join(home, '.minecraft');
	}
};

export interface Env {
	os: string, version: string, app: string, appData: string, log: string, date: string,
	game: string, save: string, resource: string, temp: string
}

// Filled once by initEnv() before the app is mounted, then read synchronously.
export const env = {} as Env;

const directoryKeys = ['game', 'save', 'resource', 'temp'] as const;
export function saveDirectories(): void {
	window.localStorage.setItem('mapcraft-directories', JSON.stringify(Object.fromEntries(directoryKeys.map((key) => [key, env[key]]))));
}

export async function initEnv(): Promise<void> {
	const os = platform();
	const s = sep();
	const game = gameDir(os, await homeDir(), await dataDir(), s);
	Object.assign(env, {
		os,
		version: await getVersion(),
		app: await resourceDir(),
		appData: await appDataDir(),
		log: await appLogDir(),
		date: new Date().toISOString().replace(/[-:.]/g, '_'),
		game,
		save: [game, 'saves'].join(s),
		resource: [game, 'resourcepacks'].join(s),
		temp: await tempDir()
	});
	try {
		const stored: unknown = JSON.parse(window.localStorage.getItem('mapcraft-directories') ?? '{}');
		if (stored && typeof stored === 'object') {
			for (const key of directoryKeys) {
				const value = (stored as Record<string, unknown>)[key];
				if (typeof value === 'string' && value.length) env[key] = value;
			}
		}
	} catch (error) { console.error('Could not restore directory settings', error); }
}
