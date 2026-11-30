// The world pipeline off the UI thread: jar resources, region scans, relief and section meshes.
// The page only reads files and transfers their bytes here.
import { bakeResources, bakeTextures, type Texture } from '../../../core/world/baker.ts';
import type { Bounds } from '../../../core/world/region.ts';
import { Scene } from '../../../core/world/scene.ts';
import { indexZip, unpackEntry, type ZipEntry } from '../../../core/world/zip.ts';

export type Request =
	| { type: 'resources'; key: string; bytes?: Uint8Array }
	| { type: 'textures' }
	| { type: 'regions'; keys: Record<string, string> }
	| { type: 'region'; rr: string; key: string; bytes: Uint8Array }
	| { type: 'relief'; area: Bounds }
	| { type: 'world'; area: Bounds; y1: number; points: number[][]; reset: boolean };
type Cached = { pixels: Uint8Array; textures: Record<string, Texture>; json: Record<string, ZipEntry> };

const port = self as unknown as { postMessage(message: unknown, transfer?: Transferable[]): void; onmessage: (e: MessageEvent) => void };
let cache: Cached | undefined, scene: Scene | undefined, sceneKey = '', current = 0;
let loaded: { area: string; y0: number; y1: number; sent: Set<string> } | undefined;

function db(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const open = indexedDB.open('mapcraft-world', 1);
		open.onupgradeneeded = () => open.result.createObjectStore('jar');
		open.onsuccess = () => resolve(open.result);
		open.onerror = () => reject(open.error);
	});
}
async function idb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest | void): Promise<T | undefined> {
	try {
		const tx = (await db()).transaction('jar', mode), request = run(tx.objectStore('jar'));
		return await new Promise((resolve, reject) => {
			tx.oncomplete = () => resolve(request?.result as T);
			tx.onerror = () => reject(tx.error);
		});
	} catch { return undefined; } // no cache (private mode, quota): bake again next time
}

/** Texture layers, plus the model and blockstate JSON kept compressed (inflated when a block first shows up). */
function bake(bytes: Uint8Array): Cached {
	const zip = indexZip(bytes), json: Record<string, ZipEntry> = {};
	for (const name of zip.names) if (/^assets\/minecraft\/(models|blockstates)\/.+\.json$/.test(name)) {
		const entry = zip.entry(name)!;
		json[name] = { ...entry, data: entry.data.slice() }; // own copy: the jar buffer is dropped
	}
	return { ...bakeTextures(zip), json };
}

async function handle(call: number, data: Request, timings: Record<string, number>): Promise<{ result?: unknown; transfer?: Transferable[] }> {
	const lap = (label: string, start: number) => { timings[label] = Math.round(performance.now() - start); };
	let start = performance.now();
	switch (data.type) {
	case 'resources': {
		if (scene && data.key === sceneKey) return { result: true };
		cache = await idb<Cached>('readonly', (s) => s.get(data.key));
		lap('cache read', start);
		if (!cache) {
			if (!data.bytes) return { result: false };
			start = performance.now();
			cache = bake(data.bytes);
			lap('jar bake', start);
			void idb('readwrite', (s) => { s.clear(); s.put(cache, data.key); });
		}
		const json = cache.json;
		scene = new Scene(bakeResources({ read: (path) => json[path] && unpackEntry(json[path]) }, cache.textures));
		sceneKey = data.key; loaded = undefined;
		return { result: true };
	}
	case 'textures': return { result: cache?.pixels.slice() };
	case 'regions': return { result: scene ? scene.missing(data.keys) : Object.keys(data.keys) };
	case 'region': scene!.setRegion(data.rr, data.key, data.bytes); loaded = undefined; return {};
	case 'relief': {
		scene!.load(data.area);
		lap('chunks', start); start = performance.now();
		const blob = new Blob([scene!.reliefBmp(data.area)], { type: 'image/bmp' });
		lap('relief', start);
		return { result: blob };
	}
	case 'world': {
		const id = ++current, area = JSON.stringify(data.area);
		scene!.load(data.area);
		lap('chunks', start);
		if (data.reset || !loaded || loaded.area !== area) {
			const floor = scene!.floor(data.area);
			loaded = { area, y0: Math.floor((floor ?? data.y1) - 8), y1: data.y1, sent: new Set() };
			port.postMessage({ type: 'clear', call });
		}
		loaded.y1 = Math.max(loaded.y1, data.y1, loaded.y0);
		const { sent } = loaded;
		let slice = performance.now(), count = 0;
		start = performance.now();
		for (const [sx, sy, sz] of scene!.sections(data.area, loaded.y0, loaded.y1, data.points)) {
			const key = `${sx},${sy},${sz}`;
			if (sent.has(key)) continue;
			sent.add(key);
			const mesh = scene!.mesh(sx, sy, sz);
			if (mesh) { port.postMessage({ type: 'section', call, mesh }); count++; }
			// Let a newer request (or a cancel) in between slices of work.
			if (performance.now() - slice > 12) {
				await new Promise((resolve) => setTimeout(resolve));
				if (id !== current) return { result: 'cancelled' };
				slice = performance.now();
			}
		}
		lap('mesh', start);
		timings.sections = count;
		return { result: 'done' };
	}
	}
}

port.onmessage = async ({ data }: MessageEvent<{ id: number; request: Request }>) => {
	const timings: Record<string, number> = {};
	try {
		const { result, transfer } = await handle(data.id, data.request, timings);
		port.postMessage({ id: data.id, result, timings }, transfer);
	} catch (e) {
		port.postMessage({ id: data.id, error: String(e instanceof Error ? e.message : e) });
	}
};
