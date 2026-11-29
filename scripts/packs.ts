import { readdirSync, readFileSync } from 'node:fs';

/** Repo pack folder -> zip name the app loads (src-tauri/resources in a build, the dev server in `pnpm dev:app`). */
export const PACKS: [string, string][] = [['datapack', 'datapack.zip'], ['datapack-editor', 'datapack-editor.zip'], ['resource-pack', 'resourcepack.zip']];

/** Absolute path of a repo pack folder. */
export const packDir = (src: string): string => new URL(`../${src}`, import.meta.url).pathname.replace(/^\/(\w:)/, '$1');

/** Fixed mtime keeps a zip byte-identical between runs. */
export const ZIP_MTIME = new Date(2000, 0, 1);

const SKIP = /^(spyglass\.json|\.github|gen|README.*)$/i;

/** Files of a pack folder to zip, by relative path; dev-only files are skipped at the pack root only. */
export function collect(root: string, dir = '', out: Record<string, Uint8Array> = {}): Record<string, Uint8Array> {
	const entries = readdirSync(`${root}/${dir}`, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
	for (const e of entries) {
		if (!dir && SKIP.test(e.name)) continue;
		const rel = dir + e.name;
		if (e.isDirectory()) collect(root, `${rel}/`, out);
		else out[rel] = readFileSync(`${root}/${rel}`);
	}
	return out;
}
