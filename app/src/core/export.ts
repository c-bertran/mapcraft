import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { EDITOR_DATA_DIR, EDITOR_DATAPACK_DIR } from './packs';

export interface ExportReader {
	/** Yields the file's bytes in chunks. A chunk may be reused after the next iteration. */
	openChunks(path: string): AsyncIterable<Uint8Array>;
}

export interface ExportSink {
	write(chunk: Uint8Array): Promise<void>;
	close(): Promise<void>;
}

export const CHUNK_SIZE = 1024 * 1024;

// Editor-only or lock files the game must not get. v1 also dropped datapacks/mapcraft(-data) and
// re-added fresh copies; in v2 those are installed in the world already, and resources.zip is
// written into the world before export, so both stay.
const EXCLUDED = new Set(['session.lock', 'mapcraft.yaml', 'map.zip']);

// walk('') joins with '/', so a prefix test is enough. Published maps carry the runtime only (D9),
// without the editor's buffer dimension, command storage and clipboard templates.
const EDITOR_PACKS = [`${EDITOR_DATAPACK_DIR}/`, `${EDITOR_DATA_DIR}/`, 'dimensions/mapcraft_editor/', 'data/mapcraft_editor/', 'generated/mapcraft_editor/'];

export function selectFiles(paths: string[]): string[] {
	return paths.filter((p) => !EXCLUDED.has(p) && !EDITOR_PACKS.some((d) => p.startsWith(d)));
}

// Already compressed: stored as-is (region chunks are zlib'd, the rest are compressed formats).
const STORED = /\.(mca|mcc|png|jpe?g|ogg|zip|jar|gz)$/i;

export async function exportMap(files: string[], reader: ExportReader, sink: ExportSink): Promise<void> {
	const queue: Uint8Array[] = [];
	let failure: Error | null = null;
	const zip = new Zip((err, chunk) => {
		if (err) failure = err;
		else queue.push(chunk);
	});
	// fflate's callback is sync: queue its output and drain it before reading more input.
	const drain = async () => {
		for (let c = queue.shift(); c; c = queue.shift()) await sink.write(c);
		if (failure) throw failure;
	};

	for (const path of files) {
		const entry = STORED.test(path) ? new ZipPassThrough(path) : new ZipDeflate(path, { level: 6 });
		zip.add(entry);
		for await (const chunk of reader.openChunks(path)) {
			entry.push(chunk, false);
			await drain();
		}
		entry.push(new Uint8Array(0), true);
		await drain();
	}
	zip.end();
	await drain();
	await sink.close();
}

/** Write a sibling temporary archive, then replace the destination only after success. */
export async function exportWorldTauri(worldDir: string, outPath: string): Promise<void> {
	const { open, create, readDir, rename, remove, exists } = await import('@tauri-apps/plugin-fs');
	const { resolve } = await import('@tauri-apps/api/path');
	const absoluteOutput = await resolve(outPath);
	const temp = `${absoluteOutput}.${crypto.randomUUID()}.tmp`;
	const walk = async (rel: string): Promise<string[]> => {
		const out: string[] = [];
		for (const e of await readDir(rel ? `${worldDir}/${rel}` : worldDir)) {
			const p = rel ? `${rel}/${e.name}` : e.name;
			if (e.isDirectory) out.push(...(await walk(p)));
			else if (e.isFile) out.push(p);
		}
		return out;
	};
	const buf = new Uint8Array(CHUNK_SIZE);
	const reader: ExportReader = {
		async *openChunks(path) {
			const f = await open(`${worldDir}/${path}`, { read: true });
			try {
				for (let n = await f.read(buf); n; n = await f.read(buf)) yield buf.subarray(0, n);
			} finally {
				await f.close();
			}
		},
	};
	const paths = selectFiles(await walk(''));
	const files: string[] = [];
	for (const path of paths) {
		const absolute = await resolve(worldDir, path);
		if (absolute.toLowerCase() !== absoluteOutput.toLowerCase()) files.push(path);
	}
	let out: Awaited<ReturnType<typeof create>> | undefined;
	try {
		out = await create(temp);
		await exportMap(files, reader, {
			write: async (chunk) => {
				for (let offset = 0; offset < chunk.length;) {
					const written = await out!.write(chunk.subarray(offset));
					if (!written) throw new Error('Export stopped: the file write made no progress.');
					offset += written;
				}
			},
			close: async () => { await out!.close(); out = undefined; },
		});
		await rename(temp, absoluteOutput);
	} finally {
		try { await out?.close(); }
		finally { if (await exists(temp)) await remove(temp); }
	}
}
