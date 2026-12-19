import { exists, mkdir, readDir, readFile, remove, writeFile } from '@tauri-apps/plugin-fs';
import { parseBuffer } from 'music-metadata';
import { env } from '@/app/env';
import { mapPackDir } from '@/app/core/packs';
import { gainToTarget, integratedLoudness, samplePeak } from './loudness';
import type { FileInfo } from './model';

const root = (mapDir: string) => `${env.resource}/${mapPackDir(mapDir.split(/[\\/]/).pop()!)}/assets/mapcraft/sounds`;
const pathOf = (mapDir: string, file: string) => `${root(mapDir)}/${file}.ogg`;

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

let ctx: AudioContext | undefined;
export const audioContext = (): AudioContext => ctx ??= new AudioContext();
const decoded = new Map<string, Promise<AudioBuffer>>();

export function decodeSound(mapDir: string, file: string): Promise<AudioBuffer> {
	const key = `${mapDir}|${file}`;
	if (!decoded.has(key)) decoded.set(key, readSound(mapDir, file).then((b) => audioContext().decodeAudioData(b.slice().buffer)));
	const p = decoded.get(key)!;
	p.catch(() => decoded.delete(key));
	return p;
}

export function peaks(buf: AudioBuffer, n: number): number[] {
	const data = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
	const size = Math.max(1, Math.floor(buf.length / n));
	return Array.from({ length: n }, (_, i) => {
		let m = 0;
		for (const d of data) for (let j = i * size; j < Math.min(d.length, (i + 1) * size); j += 8) m = Math.max(m, Math.abs(d[j]));
		return m;
	});
}

interface ImportOptions { mono: boolean, trim: boolean, normalize: boolean, gain: number, quality: number }
export interface Level { lufs: number, peak: number }

export const measure = (channels: Float32Array[], rate: number): Level => ({ lufs: integratedLoudness(channels, rate), peak: samplePeak(channels) });

// Decodes a picked file with the webview and measures it.
export async function measureFile(file: File): Promise<Level> {
	const buf = await audioContext().decodeAudioData(await file.arrayBuffer());
	return measure(Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), buf.sampleRate);
}

function process(buf: AudioBuffer, o: ImportOptions): Float32Array[] {
	let chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).slice());
	if (o.mono && chans.length > 1) chans = [chans[0].map((_, i) => chans.reduce((s, c) => s + c[i], 0) / chans.length)];
	if (o.trim) {
		const loud = (i: number) => chans.some((c) => Math.abs(c[i]) > 0.00316); // -50 dB
		let a = 0;
		let b = chans[0].length;
		while (a < b && !loud(a)) a++;
		while (b > a && !loud(b - 1)) b--;
		chans = chans.map((c) => c.slice(a, b));
	}
	// Normalize replaces the manual gain; the peak cap keeps it from clipping.
	const db = o.normalize ? (() => { const l = measure(chans, buf.sampleRate); return gainToTarget(l.lufs, l.peak); })() : o.gain;
	if (db !== 0) {
		const k = 10 ** (db / 20);
		for (const c of chans) for (let i = 0; i < c.length; i++) c[i] *= k;
	}
	return chans;
}

function encode(channels: Float32Array[], sampleRate: number, quality: number): Promise<Uint8Array> {
	const worker = new Worker(new URL('./encode.worker.ts', import.meta.url), { type: 'module' });
	return new Promise<Uint8Array>((resolve, reject) => {
		worker.onmessage = (e: MessageEvent<{ bytes?: Uint8Array, error?: string }>) => e.data.bytes ? resolve(e.data.bytes) : reject(new Error(e.data.error));
		worker.onerror = (e) => reject(new Error(e.message));
		worker.postMessage({ channels, sampleRate, quality });
	}).finally(() => worker.terminate());
}

// A Vorbis .ogg that no option changes is copied as is; anything else is decoded by the webview and re-encoded.
export async function importSound(mapDir: string, file: File, dest: string, o: ImportOptions): Promise<FileInfo> {
	const bytes = new Uint8Array(await file.arrayBuffer());
	const info = await fileInfo(bytes).catch(() => undefined);
	let out: Uint8Array = bytes;
	let result: FileInfo = { channels: info?.channels, duration: info?.duration };
	if (!/vorbis/i.test(info?.codec ?? '') || o.trim || o.normalize || o.gain !== 0 || (o.mono && (info?.channels ?? 2) > 1)) {
		const buf = await audioContext().decodeAudioData(bytes.slice().buffer);
		const chans = process(buf, o);
		out = await encode(chans, buf.sampleRate, o.quality);
		result = { channels: chans.length, duration: chans[0].length / buf.sampleRate };
	}
	const path = pathOf(mapDir, dest);
	await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true });
	await writeFile(path, out);
	decoded.delete(`${mapDir}|${dest}`);
	return result;
}
