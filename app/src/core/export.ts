import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { EDITOR_DATA_DIR, EDITOR_DATAPACK_DIR } from './packs';

interface ExportReader {
	openChunks(path: string): AsyncIterable<Uint8Array>;
}

interface ExportSink {
	write(chunk: Uint8Array): Promise<void>;
	close(): Promise<void>;
}

const CHUNK_SIZE = 1024 * 1024;

const EXCLUDED = new Set(['session.lock', 'mapcraft.yaml', 'map.zip']);
const EDITOR_PACKS = [`${EDITOR_DATAPACK_DIR}/`, `${EDITOR_DATA_DIR}/`, 'dimensions/mapcraft-editor/', 'data/mapcraft-editor/', 'generated/mapcraft-editor/'];
const STORED = /\.(mca|mcc|png|jpe?g|ogg|zip|jar|gz)$/i;

export function selectFiles(paths: string[]): string[] {
	return paths.filter((p) => !EXCLUDED.has(p) && !EDITOR_PACKS.some((dir) => p.startsWith(dir)));
}

export type OnFile = (done: number, total: number) => void;

export async function exportMap(files: string[], reader: ExportReader, sink: ExportSink, onFile?: OnFile): Promise<void> {
	const queue: Uint8Array[] = [];
	let failure: Error | null = null;
	const zip = new Zip((err, chunk) => {
		if (err) {
			failure = err;
		} else {
			queue.push(chunk);
		}
	});
	const drain = async () => {
		for (let chunk = queue.shift(); chunk; chunk = queue.shift()) {
			await sink.write(chunk);
		}
		if (failure) {
			throw failure;
		}
	};
	for (const [i, path] of files.entries()) {
		const entry = STORED.test(path) ? new ZipPassThrough(path) : new ZipDeflate(path, { level: 6 });
		zip.add(entry);
		for await (const chunk of reader.openChunks(path)) {
			entry.push(chunk, false);
			await drain();
		}
		entry.push(new Uint8Array(0), true);
		await drain();
		onFile?.(i + 1, files.length);
	}
	zip.end();
	await drain();
	await sink.close();
}

export async function exportWorldTauri(worldDir: string, outPath: string, onFile?: OnFile): Promise<void> {
	const { open, create, readDir, rename, remove, exists } = await import('@tauri-apps/plugin-fs');
	const { resolve } = await import('@tauri-apps/api/path');
	const absoluteOutput = await resolve(outPath);
	const temp = `${absoluteOutput}.${crypto.randomUUID()}.tmp`;
	const walk = async (rel: string): Promise<string[]> => {
		const out: string[] = [];
		for (const entry of await readDir(rel ? `${worldDir}/${rel}` : worldDir)) {
			const path = rel ? `${rel}/${entry.name}` : entry.name;
			if (entry.isDirectory) {
				out.push(...(await walk(path)));
			} else if (entry.isFile) {
				out.push(path);
			}
		}
		return out;
	};
	const buffer = new Uint8Array(CHUNK_SIZE);
	const reader: ExportReader = {
		async *openChunks(path) {
			const file = await open(`${worldDir}/${path}`, { read: true });
			try {
				for (let n = await file.read(buffer); n; n = await file.read(buffer)) {
					yield buffer.subarray(0, n);
				}
			} finally {
				await file.close();
			}
		},
	};
	const files: string[] = [];
	for (const path of selectFiles(await walk(''))) {
		const absolute = await resolve(worldDir, path);
		if (absolute.toLowerCase() !== absoluteOutput.toLowerCase()) {
			files.push(path);
		}
	}
	let out: Awaited<ReturnType<typeof create>> | undefined;
	try {
		out = await create(temp);
		await exportMap(files, reader, {
			write: async (chunk) => {
				for (let offset = 0; offset < chunk.length;) {
					const written = await out!.write(chunk.subarray(offset));
					if (!written) {
						throw new Error('Export stopped: the file write made no progress.');
					}
					offset += written;
				}
			},
			close: async () => {
				await out!.close();
				out = undefined;
			},
		}, onFile);
		await rename(temp, absoluteOutput);
	} finally {
		try {
			await out?.close();
		} finally {
			if (await exists(temp)) {
				await remove(temp);
			}
		}
	}
}
