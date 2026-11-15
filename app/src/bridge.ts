// TEMPORARY. Single seam between the UI and everything that used to be Electron / Node / mapcraft-api.
// Every call throws until a later task ports it. Phase 3/5 replace these with Tauri plugins and generators.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getCurrentWindow } from '@tauri-apps/api/window';
import { message, open } from '@tauri-apps/plugin-dialog';
import { openUrl, revealItemInDir } from '@tauri-apps/plugin-opener';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { exit } from '@tauri-apps/plugin-process';
import { exists, open as openFile, readDir, readFile, SeekMode, stat } from '@tauri-apps/plugin-fs';
import { listMaps } from './core/maps';
import { parseLog, rotate, type LogState } from './core/shell';
import { env } from './env';
import { builtinList } from '@/builtin/front';
import lang from './i18n';
import type { ipcCommand, minecraftVersion, shellModel } from '@/types';

export type { minecraftVersion };
export { env };

// Any property chain is callable; calling it throws "not ported: <chain>".
// `impl` holds the ported members; anything else on the chain stays a throwing stub.
const stub = (name: string, impl: any = {}): any =>
	new Proxy(function () { /* target must be a function to be callable */ }, {
		get: (_t, key) => (typeof key !== 'string' ? undefined : key in impl ? impl[key] : stub(`${name}.${key}`)),
		apply: () => { throw new Error(`not ported: ${name}`); }
	});

// window.ipc: send, invoke, receiveAll, remove (channels: window::*, dialog::*, editor::*, shell::command, update::*)
const notPorted = (kind: string, channel: string): never => { throw new Error(`not ported: ipc.${kind}(${channel})`); };
const win = () => getCurrentWindow(); // lazy: no window outside Tauri
const pick = async (directory: boolean, defaultPath: string = env.game, filters?: { name: string, extensions: string[] }[]) => {
	const path = await open({ directory, defaultPath, filters });
	return { canceled: path === null, filePaths: path === null ? [] : [path] };
};
const sends: Record<string, (...a: any[]) => unknown> = {
	'window::close': () => win().close(),
	'window::minimize': () => win().minimize(),
	'window::maximize': () => win().toggleMaximize(),
	'window::fullscreen': async () => win().setFullscreen(!(await win().isFullscreen())),
	// v1 showed the error then died; there was no relaunch.
	'window::crash': async (error: string) => { await message(error, { title: 'Mapcraft', kind: 'error' }); await exit(1); },
	'dialog::open-directory': (path: string) => revealItemInDir(path),
	'dialog::open-external': (url: string) => openUrl(url),
	// v1 relayed this through the main process back to the renderer as 'shell::command'.
	'shell::new-command': (command: ipcCommand) => listeners.get('shell::command')?.forEach((fn) => fn(command)),
	// Desktop notifications have no click event in Tauri, so 'notification::selected' is never emitted.
	'notification::push': async (e: { text: { title: string, description: string } }) => {
		if (await isPermissionGranted() || await requestPermission() === 'granted')
			sendNotification({ title: e.text.title, body: e.text.description });
	}
};
const invokes: Record<string, (...a: any[]) => Promise<unknown>> = {
	'dialog::select-file': (path?: string, filters?: any) => pick(false, path, filters),
	'dialog::select-directory': (path?: string) => pick(true, path)
};
// Renderer-side listeners; later tasks (shell watcher, updater) emit into this.
const listeners = new Map<string, Set<(...a: any[]) => void>>();
export const ipc: any = {
	send: (channel: string, ...a: any[]) => (sends[channel] ?? notPorted('send', channel))(...a),
	invoke: (channel: string, ...a: any[]) => (invokes[channel] ?? notPorted('invoke', channel))(...a),
	receiveAll: (channel: string, fn: (...a: any[]) => void) => { listeners.set(channel, (listeners.get(channel) ?? new Set()).add(fn)); },
	remove: (channel: string, fn: (...a: any[]) => void) => { listeners.get(channel)?.delete(fn); }
};
// Log command bridge: Mapcraft functions print `/mapcraft ...` lines into latest.log.
// A stat poll (not plugin-fs watch): same 2.5 s as v1's retry, and no per-OS watcher quirks.
const shellCommands: shellModel[] = builtinList.flatMap((b) => b.shell ?? []);
let logWatched = false;
let logState: LogState | undefined; // undefined until the first stat: history is not replayed
const stored = (key: string) => window.localStorage.getItem(key)?.split('|')[1];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dispatch = (plugin: string, ret: ipcCommand['ret']) => {
	const user = JSON.parse(stored('user') ?? '{}').minecraftUsername;
	if (typeof user !== 'string' || ret.player?.toLowerCase() !== user.toLowerCase()) return;
	const l = lang[stored('lang') ?? 'en-US']?.builtin?.[plugin.toLowerCase()];
	const command: ipcCommand = { plugin, ret, text: { title: cap(l?.menu?.name ?? plugin), description: cap(l?.notification ?? '') } };
	if (ret.notification !== false) ipc.send('notification::push', command);
	ipc.send('shell::new-command', command);
};
const readAppended = async (path: string, from: number, size: number) => {
	const buf = new Uint8Array(size - from);
	const file = await openFile(path, { read: true });
	try {
		await file.seek(from, SeekMode.Start);
		let n = 0;
		for (let r = 1; n < buf.length && r > 0; n += r) r = (await file.read(buf.subarray(n))) ?? 0;
		return buf.subarray(0, n);
	} finally {
		await file.close();
	}
};
const pollLog = async () => {
	const path = `${env.game}/logs/latest.log`;
	let size: number;
	try {
		size = (await stat(path)).size;
	} catch {
		logWatched = false; // Minecraft has not created it yet; a later file is read from its start
		if (logState) logState = { offset: 0, rest: '' };
		return;
	}
	logWatched = true;
	logState = rotate(logState ?? { offset: size, rest: '' }, size);
	if (size === logState.offset) return;
	try {
		const bytes = await readAppended(path, logState.offset, size);
		const parsed = parseLog(logState, new TextDecoder().decode(bytes), bytes.length, shellCommands);
		logState = parsed.state;
		parsed.commands.forEach((c) => dispatch(c.plugin, c.ret));
	} catch (e) {
		console.error('log bridge', e);
	}
};
let logTimer: ReturnType<typeof setInterval> | undefined;
const logIsWatch = () => {
	logTimer ??= setInterval(pollLog, 2500); // first call comes from App.vue after initEnv()
	return logWatched;
};
// window.mapcraft: engine.*, getMap, logIsWatch, updateConfig, clipboard.writeText, module.path.resolve/normalize
const dataUrl = async (file: string) => {
	const bytes = await readFile(file);
	let bin = '';
	for (const b of bytes) bin += String.fromCharCode(b);
	return `data:image/png;base64,${btoa(bin)}`;
};
const getMap = async (dir: string) => {
	const entries = await Promise.all((await readDir(dir)).map(async (e) => {
		const base = `${dir}/${e.name}`;
		const hasIcon = e.isDirectory && await exists(`${base}/icon.png`);
		return {
			name: e.name,
			isDirectory: e.isDirectory,
			hasLevelDat: e.isDirectory && await exists(`${base}/level.dat`),
			icon: hasIcon ? await dataUrl(`${base}/icon.png`) : false as const
		};
	}));
	const maps = listMaps(dir, entries);
	if (!maps.length) throw 'NO_MAPS'; // eslint-disable-line no-throw-literal -- the UI compares against this string
	return maps;
};
// Sync join with '/', which Windows accepts too; enough for the paths the UI builds (all absolute).
const resolve = (...parts: string[]) => parts.join('/').replace(/[\\/]+/g, '/');
export const mapcraft: any = stub('mapcraft', { clipboard: { writeText }, getMap, logIsWatch, module: { path: { resolve } } });
// window.log: info, error
// Console only for now; the log file comes with the engine/log task.
export const log: any = { info: console.info, error: console.error };
// window.update: check, install, getStat
export const update: any = stub('update');
// preload APIs of each editor (window.<editor>)
export const advancement: any = stub('advancement');
export const cutscene: any = stub('cutscene');
export const music: any = stub('music');
export const recipe: any = stub('recipe');
export const trigger: any = stub('trigger');
export const utility: any = stub('utility');

// mapcraft-api/frontend
export const minecraft = {
	get: (_version: string, _type: string): any => { throw new Error('not ported: minecraft.get'); },
	minecraft: (): minecraftVersion[] => { throw new Error('not ported: minecraft.minecraft'); },
	semverCompare: (_a: string, _b: string): number => { throw new Error('not ported: minecraft.semverCompare'); }
};
