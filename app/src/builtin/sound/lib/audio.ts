import { exists, mkdir, readDir, readFile, remove, writeFile } from '@tauri-apps/plugin-fs';
import { parseBuffer } from 'music-metadata';
import { env } from '@/app/env';
import { mapPackDir } from '@/app/core/packs';
import type { FileInfo } from './model';

// Sound files live in the map resource pack: assets/mapcraft/sounds/<file>.ogg, next to the generated sounds.json.
const root = (mapDir: string) => `${env.resource}/${mapPackDir(mapDir.split(/[\\/]/).pop()!)}/assets/mapcraft/sounds`;
const pathOf = (mapDir: string, file: string) => `${root(mapDir)}/${file}.ogg`;

/** Every .ogg under the sounds folder, as paths without the extension. */
export async function listFiles(mapDir: string): Promise<Map<string, FileInfo>> {
	const out = new Map<string, FileInfo>();
	const walk = async (dir: string, rel: string) => {
		for (const e of await readDir(dir)) {
			if (e.isDirectory) await walk(`${dir}/${e.name}`, `${rel}${e.name}/`);
			else if (e.name.toLowerCase().endsWith('.ogg')) out.set(`${rel}${e.name.slice(0, -4)}`, {});
		}
	};
	if (await exists(root(mapDir))) await walk(root(mapDir), '');
	return out;
}

export const readSound = (mapDir: string, file: string): Promise<Uint8Array> => readFile(pathOf(mapDir, file));
export async function fileInfo(bytes: Uint8Array): Promise<FileInfo & { codec?: string }> {
	const { format } = await parseBuffer(bytes, { mimeType: 'audio/ogg' });
	return { channels: format.numberOfChannels, duration: format.duration, codec: format.codec };
}
export async function removeSound(mapDir: string, file: string): Promise<void> {
	if (await exists(pathOf(mapDir, file))) await remove(pathOf(mapDir, file));
}

// Preview: decoded once per file. shortcut: the cache never shrinks; fine for a map's few hundred sounds, add an LRU if memory shows up.
let ctx: AudioContext | undefined;
export const audioContext = (): AudioContext => ctx ??= new AudioContext();
const decoded = new Map<string, Promise<AudioBuffer>>();
export const decodeSound = (mapDir: string, file: string): Promise<AudioBuffer> => {
	const key = `${mapDir}|${file}`;
	if (!decoded.has(key)) decoded.set(key, readSound(mapDir, file).then((b) => audioContext().decodeAudioData(b.slice().buffer)));
	const p = decoded.get(key)!;
	p.catch(() => decoded.delete(key));
	return p;
};
export const forget = (mapDir: string, file: string): void => { decoded.delete(`${mapDir}|${file}`); };

/** Peak of each of `n` slices, 0..1 (all channels). */
export function peaks(buf: AudioBuffer, n: number): number[] {
	const data = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
	const size = Math.max(1, Math.floor(buf.length / n));
	return Array.from({ length: n }, (_, i) => {
		let m = 0;
		for (const d of data) for (let j = i * size; j < Math.min(d.length, (i + 1) * size); j += 8) m = Math.max(m, Math.abs(d[j]));
		return m;
	});
}

export interface ImportOptions { mono: boolean, trim: boolean, normalize: boolean, quality: number }
/** Mono downmix, silence trim (Godot's -50 dB) and peak normalize (-1 dBFS) of decoded audio. */
export function process(buf: AudioBuffer, o: ImportOptions): Float32Array[] {
	let chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).slice());
	if (o.mono && chans.length > 1) chans = [chans[0].map((_, i) => chans.reduce((s, c) => s + c[i], 0) / chans.length)];
	if (o.trim) {
		const loud = (i: number) => chans.some((c) => Math.abs(c[i]) > 0.00316);
		let a = 0, b = chans[0].length;
		while (a < b && !loud(a)) a++;
		while (b > a && !loud(b - 1)) b--;
		chans = chans.map((c) => c.slice(a, b));
	}
	if (o.normalize) {
		const peak = Math.max(...chans.map((c) => c.reduce((m, x) => Math.max(m, Math.abs(x)), 0)));
		if (peak > 0) chans.forEach((c) => c.forEach((x, i) => { c[i] = x * (0.891 / peak); }));
	}
	return chans;
}

function encode(channels: Float32Array[], sampleRate: number, quality: number): Promise<Uint8Array> {
	const worker = new Worker(new URL('./encode.worker.ts', import.meta.url), { type: 'module' });
	return new Promise<Uint8Array>((resolve, reject) => {
		worker.onmessage = (e: MessageEvent<{ bytes?: Uint8Array, error?: string }>) => { if (e.data.bytes) resolve(e.data.bytes); else reject(new Error(e.data.error)); };
		worker.onerror = (e) => reject(new Error(e.message));
		worker.postMessage({ channels, sampleRate, quality });
	}).finally(() => worker.terminate());
}

/**
 * Writes an imported file to assets/mapcraft/sounds/<dest>.ogg. A Vorbis .ogg that no option changes is copied as is;
 * anything else (wav, mp3, flac, Opus, or a file to downmix, trim or normalize) is decoded by the webview and re-encoded.
 */
export async function importSound(mapDir: string, file: File, dest: string, o: ImportOptions): Promise<FileInfo> {
	const bytes = new Uint8Array(await file.arrayBuffer());
	const info = await fileInfo(bytes).catch(() => undefined);
	const vorbis = /vorbis/i.test(info?.codec ?? '');
	const needsWork = o.trim || o.normalize || (o.mono && (info?.channels ?? 2) > 1);
	let out: Uint8Array = bytes;
	let result: FileInfo = { channels: info?.channels, duration: info?.duration };
	if (!vorbis || needsWork) {
		const buf = await audioContext().decodeAudioData(bytes.slice().buffer);
		const chans = process(buf, o);
		out = await encode(chans, buf.sampleRate, o.quality);
		result = { channels: chans.length, duration: chans[0].length / buf.sampleRate };
	}
	await mkdir(pathOf(mapDir, dest).slice(0, pathOf(mapDir, dest).lastIndexOf('/')), { recursive: true });
	await writeFile(pathOf(mapDir, dest), out);
	forget(mapDir, dest);
	return result;
}
