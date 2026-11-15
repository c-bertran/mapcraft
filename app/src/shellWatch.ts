import { ref } from 'vue';
import { open as openFile, SeekMode, stat } from '@tauri-apps/plugin-fs';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';
import { parseLog, rotate, type LogState } from './core/shell';
import { env } from './env';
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
const dispatch = (plugin: string, ret: ipcCommand['ret']) => {
	const user = userStore().minecraftUsername;
	if (typeof user !== 'string' || ret.player?.toLowerCase() !== user.toLowerCase()) return;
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
	} catch {
		logWatched.value = false; // Minecraft has not created it yet; a later file is read from its start
		logState = { offset: 0, rest: '' };
  decoder = new TextDecoder();
		return;
	}
	logWatched.value = true;
	if (logState && size < logState.offset) decoder = new TextDecoder();
 logState = rotate(logState ?? { offset: size, rest: '' }, size);
	if (size === logState.offset) return;
	try {
		while (logState.offset < size) {
   const bytes = await readAppended(path, logState.offset, size);
   if (!bytes.length) break;
   const parsed = parseLog(logState, decoder.decode(bytes, { stream: true }), bytes.length, shellCommands);
   logState = parsed.state;
   parsed.commands.forEach((c) => dispatch(c.plugin, c.ret));
  }
	} catch (e) {
		console.error('log bridge', e);
	}
 } finally { polling = false; }
};
let logTimer: ReturnType<typeof setInterval> | undefined;
export const startLogWatch = (): (() => void) => {
 if ('__TAURI_INTERNALS__' in window) {
  void pollLog();
  logTimer ??= setInterval(() => void pollLog().catch(console.error), 2500);
 }
 return () => { clearInterval(logTimer); logTimer = undefined; };
};
