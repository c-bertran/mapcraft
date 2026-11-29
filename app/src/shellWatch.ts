import { ref } from 'vue';
import { open as openFile, SeekMode, stat } from '@tauri-apps/plugin-fs';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';
import { parseLog, rotate, type LogState } from './core/shell';
import { env } from './env';
import { noteSync } from './mapData';
import { builtinList } from './builtin/front';
import { userStore } from './store/user';
import { globalStore } from './store/global';
import lang from './i18n';
import type { ipcCommand, shellModel } from './types';

const listeners = new Set<(command: ipcCommand) => void>();
export function onShellCommand(listener: (command: ipcCommand) => void): () => void {
 listeners.add(listener);
 return () => { listeners.delete(listener); };
}
export function dispatchShellCommand(command: ipcCommand): void {
 for (const listener of listeners) listener(command);
}

const shellCommands: shellModel[] = builtinList.flatMap((b) => b.shell ?? []);
export const logWatched = ref(false);
let logState: LogState | undefined; // undefined until the first stat: history is not replayed
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const log = (...a: unknown[]) => console.info('[shellWatch]', ...a);
let lastStatError: string | undefined; // log a missing log file once, not every poll
const dispatch = (plugin: string, ret: ipcCommand['ret']) => {
	const user = userStore().minecraftUsername?.trim();
	if (user && ret.player?.toLowerCase() !== user.toLowerCase()) {
		log(`ignored ${plugin} command: player "${ret.player}" is not the Minecraft username set in Options ("${user}")`);
		return;
	}
	log(`dispatch ${plugin}`, ret);
	const l = lang[globalStore().lang]?.builtin?.[plugin.toLowerCase()];
	const command: ipcCommand = { plugin, ret, text: { title: cap(l?.menu?.name ?? plugin), description: cap(l?.notification ?? '') } };
	if (ret.notification !== false) {
  void (async () => {
   if (await isPermissionGranted() || await requestPermission() === 'granted')
    sendNotification({ title: command.text.title, body: command.text.description });
  })().catch(console.error);
 }
 dispatchShellCommand(command);
};
const readAppended = async (path: string, from: number, size: number) => {
	const buf = new Uint8Array(Math.min(size - from, 1024 * 1024));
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
let polling = false;
let decoder = new TextDecoder();
const pollLog = async () => {
 if (polling) return;
 polling = true;
 try {
	const path = `${env.game}/logs/latest.log`;
	let size: number;
	try {
		size = (await stat(path)).size;
	} catch (e) {
		if (String(e) !== lastStatError) console.warn('[shellWatch] cannot stat', path, e);
		lastStatError = String(e);
		logWatched.value = false; // Minecraft has not created it yet; a later file is read from its start
		logState = { offset: 0, rest: '' };
  decoder = new TextDecoder();
		return;
	}
	if (!logWatched.value) log(`watching ${path} (size ${size}, reading from byte ${logState?.offset ?? size})`);
	lastStatError = undefined;
	logWatched.value = true;
	if (logState && size < logState.offset) {
		log(`log shrank (${logState.offset} -> ${size}): game restarted, reading from the start`);
		decoder = new TextDecoder();
	}
 logState = rotate(logState ?? { offset: size, rest: '' }, size);
	if (size === logState.offset) return;
	try {
		while (logState.offset < size) {
   const bytes = await readAppended(path, logState.offset, size);
   if (!bytes.length) break;
   const text = decoder.decode(bytes, { stream: true });
   text.split(/\r?\n/).filter((l) => l.includes('/mapcraft')).forEach((l) => log('line seen:', l));
   const parsed = parseLog(logState, text, bytes.length, shellCommands);
   log(`read ${bytes.length} bytes, ${parsed.commands.length} command(s) parsed`);
   logState = parsed.state;
   const user = userStore().minecraftUsername?.trim();
   parsed.syncs.filter((s) => !user || s.player.toLowerCase() === user.toLowerCase()).forEach((s) => noteSync(s.n));
   parsed.commands.forEach((c) => dispatch(c.plugin, c.ret));
   if (parsed.reloads.some((r) => !user || r.player.toLowerCase() === user.toLowerCase())) globalStore().lastReload = Date.now();
  }
	} catch (e) {
		console.error('log bridge', e);
	}
 } finally { polling = false; }
};
let logTimer: ReturnType<typeof setInterval> | undefined;
export const startLogWatch = (): (() => void) => {
 log(`start: game dir "${env.game}", commands [${shellCommands.map((c) => c.name).join(', ')}], tauri ${'__TAURI_INTERNALS__' in window}`);
 if ('__TAURI_INTERNALS__' in window) {
  void pollLog();
  logTimer ??= setInterval(() => void pollLog().catch(console.error), 500); // in-game edits reload ~1.5 s after the line (datapack-editor sync/sent)
 }
 return () => { clearInterval(logTimer); logTimer = undefined; };
};
