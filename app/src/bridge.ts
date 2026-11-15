// TEMPORARY. Single seam between the UI and everything that used to be Electron / Node / mapcraft-api.
// Every call throws until a later task ports it. Phase 3/5 replace these with Tauri plugins and generators.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { minecraftVersion } from '@/types';

export type { minecraftVersion };

// Any property chain is callable; calling it throws "not ported: <chain>".
const stub = (name: string): any =>
	new Proxy(function () { /* target must be a function to be callable */ }, {
		get: (_t, key) => (typeof key === 'string' ? stub(`${name}.${key}`) : undefined),
		apply: () => { throw new Error(`not ported: ${name}`); }
	});

// window.ipc: send, invoke, receiveAll, remove (channels: window::*, dialog::*, editor::*, shell::command, update::*)
export const ipc: any = stub('ipc');
// window.mapcraft: engine.*, getMap, logIsWatch, updateConfig, clipboard.writeText, module.path.resolve/normalize
export const mapcraft: any = stub('mapcraft');
// window.log: info, error
export const log: any = stub('log');
// window.update: check, install, getStat
export const update: any = stub('update');
// preload APIs of each editor (window.<editor>)
export const advancement: any = stub('advancement');
export const cutscene: any = stub('cutscene');
export const music: any = stub('music');
export const recipe: any = stub('recipe');
export const trigger: any = stub('trigger');
export const utility: any = stub('utility');

// window.env: directory is a value, the rest are functions
export const env = {
	get directory(): {
		os: string, app: string, appData: string, update: string, game: string,
		log: string, date: string, save: string, resource: string, temp: string
	} {
		throw new Error('not ported: env.directory');
	},
	darkMode: (): boolean => { throw new Error('not ported: env.darkMode'); },
	lang: (): string => { throw new Error('not ported: env.lang'); },
	user: (): import('@/types').userStorage => { throw new Error('not ported: env.user'); }
};

// mapcraft-api/frontend
export const minecraft = {
	get: (_version: string, _type: string): any => { throw new Error('not ported: minecraft.get'); },
	minecraft: (): minecraftVersion[] => { throw new Error('not ported: minecraft.minecraft'); },
	semverCompare: (_a: string, _b: string): number => { throw new Error('not ported: minecraft.semverCompare'); }
};
