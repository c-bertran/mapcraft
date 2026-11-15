import { reactive } from 'vue';
import { readTextFile, writeTextFile, rename } from '@tauri-apps/plugin-fs';

export const editor = reactive({ path: '', text: '', error: '', saving: false });

export async function openFunction(path: string): Promise<void> {
	const text = await readTextFile(path);
	Object.assign(editor, { path, text, error: '' });
}

export function closeFunction(): void {
	if (!editor.saving) Object.assign(editor, { path: '', text: '', error: '' });
}

export async function saveFunction(): Promise<void> {
	if (!editor.path || editor.saving) return;
	editor.saving = true;
	editor.error = '';
	try {
		await writeTextFile(`${editor.path}.tmp`, editor.text);
		await rename(`${editor.path}.tmp`, editor.path);
		editor.path = '';
		editor.text = '';
	} catch (error) {
		editor.error = String(error);
	} finally {
		editor.saving = false;
	}
}
