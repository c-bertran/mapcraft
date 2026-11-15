import { afterEach, expect, it, vi } from 'vitest';
import { startLogWatch, onShellCommand } from './shellWatch';
import type { ipcCommand } from './types';

const file = vi.hoisted(() => ({ bytes: new Uint8Array(), offset: 0 }));
vi.mock('@tauri-apps/plugin-fs', () => ({
	SeekMode: { Start: 0 },
	stat: async () => ({ size: file.bytes.length }),
	open: async () => ({
		seek: async (offset: number) => { file.offset = offset; },
		read: async (buffer: Uint8Array) => {
			const chunk = file.bytes.subarray(file.offset, file.offset + buffer.length);
			buffer.set(chunk);
			file.offset += chunk.length;
			return chunk.length;
		},
		close: async () => {}
	})
}));
vi.mock('@tauri-apps/plugin-notification', () => ({ isPermissionGranted: async () => true, requestPermission: vi.fn(), sendNotification: vi.fn() }));
const user = vi.hoisted(() => ({ minecraftUsername: 'Steve' as string | null }));
vi.mock('./store/user', () => ({ userStore: () => user }));
vi.mock('./store/global', () => ({ globalStore: () => ({ lang: 'en-US' }) }));
vi.mock('./env', () => ({ env: { game: '/game' } }));
vi.mock('./i18n', () => ({ default: {} }));
vi.mock('./builtin/front', () => ({ builtinList: [{ shell: [{
	plugin: 'test', name: 'test', fn: (args: string[]) => ({ command: args[0], player: args[1], data: { value: args[2] } })
}] }] }));

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('skips history, joins UTF8 bytes across polls, filters players, and reads a truncated log', async () => {
	vi.useFakeTimers();
	vi.stubGlobal('window', { __TAURI_INTERNALS__: {} });
	const encode = (text: string) => new TextEncoder().encode(text);
	const commands: ipcCommand[] = [];
	file.bytes = encode('history\n');
	const unsubscribe = onShellCommand((command) => commands.push(command));
	const stop = startLogWatch();
	try {
		await vi.advanceTimersByTimeAsync(0);
		const complete = encode('history\n/mapcraft test Steve é\n');
		file.bytes = complete.subarray(0, complete.length - 2);
		await vi.advanceTimersByTimeAsync(2500);
		expect(commands).toEqual([]);
		file.bytes = complete;
		await vi.advanceTimersByTimeAsync(2500);
		expect(commands[0].ret.data).toEqual({ value: 'é' });
		file.bytes = encode('/mapcraft test Other x\n');
		await vi.advanceTimersByTimeAsync(2500);
		expect(commands).toHaveLength(1);
		file.bytes = encode('/mapcraft test Steve y\n');
		// Make a missing/truncated file observable before the replacement grows again.
		file.bytes = new Uint8Array();
		await vi.advanceTimersByTimeAsync(2500);
		file.bytes = encode('/mapcraft test Steve y\n');
		await vi.advanceTimersByTimeAsync(2500);
		expect(commands[1].ret.data).toEqual({ value: 'y' });
		user.minecraftUsername = ''; // no username: every player's commands pass
		file.bytes = encode('/mapcraft test Steve y\n/mapcraft test Other z\n');
		await vi.advanceTimersByTimeAsync(2500);
		expect(commands[2].ret.data).toEqual({ value: 'z' });
	} finally { stop(); unsubscribe(); user.minecraftUsername = 'Steve'; }
});
