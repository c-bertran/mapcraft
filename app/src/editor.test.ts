import { beforeEach, expect, it, vi } from 'vitest';
import { editor, openFunction, saveFunction } from './editor';
import { readTextFile, writeTextFile, rename } from '@tauri-apps/plugin-fs';

vi.mock('@tauri-apps/plugin-fs', () => ({ readTextFile: vi.fn(), writeTextFile: vi.fn(), rename: vi.fn() }));

beforeEach(() => {
	vi.resetAllMocks();
	Object.assign(editor, { path: '', text: '', error: '', saving: false });
});

it('writes a temporary file before replacing the function', async () => {
	vi.mocked(readTextFile).mockResolvedValue('say old');
	await openFunction('/map/execute.mcfunction');
	editor.text = 'say new';
	await saveFunction();
	expect(writeTextFile).toHaveBeenCalledWith('/map/execute.mcfunction.tmp', 'say new');
	expect(rename).toHaveBeenCalledWith('/map/execute.mcfunction.tmp', '/map/execute.mcfunction');
	expect(vi.mocked(writeTextFile).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(rename).mock.invocationCallOrder[0]);
	expect(editor.path).toBe('');
});

it('keeps the dialog and edited text when the atomic replacement fails', async () => {
	vi.mocked(readTextFile).mockResolvedValue('say old');
	await openFunction('/map/execute.mcfunction');
	editor.text = 'say unsaved';
	vi.mocked(rename).mockRejectedValue(new Error('Access denied'));
	await saveFunction();
	expect(editor.path).toBe('/map/execute.mcfunction');
	expect(editor.text).toBe('say unsaved');
	expect(editor.error).toContain('Access denied');
	expect(editor.saving).toBe(false);
});
