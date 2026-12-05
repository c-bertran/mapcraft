// The world pipeline off the UI thread: jar resources, region scans, relief and section meshes.
// The page only reads files and transfers their bytes here.
import { bakeResources, bakeTextures, type Texture } from '../../../core/world/baker.ts';
import { chunkBounds, Scene, voxelRay } from '../../../core/world/scene.ts';
import { indexZip, unpackEntry, type ZipEntry } from '../../../core/world/zip.ts';

export type Request =
	| { type: 'resources'; key: string; bytes?: Uint8Array }
	| { type: 'textures' }
	| { type: 'regions'; keys: Record<string, string> }
	| { type: 'region'; rr: string; key: string; bytes: Uint8Array }
	| { type: 'relief'; chunks: number[][] }
	| { type: 'world'; chunks: number[][]; points: number[][]; reset: boolean }
	| { type: 'ray'; origin: number[]; dir: number[]; max: number };
type Cached = { pixels: Uint8Array; textures: Record<string, Texture>; json: Record<string, ZipEntry> };

const port = self as unknown as { postMessage(message: unknown, transfer?: Transferable[]): void; onmessage: (e: MessageEvent) => void };
let cache: Cached | undefined, scene: Scene | undefined, sceneKey = '', current = 0;
// Sections the page holds, by mesh origin (the renderer's key).
let loaded: { sent: Set<string> } | undefined;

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
	case 'region': if (scene!.setRegion(data.rr, data.key, data.bytes)) loaded = undefined; return {};
	case 'relief': {
		scene!.load(data.chunks);
		lap('chunks', start); start = performance.now();
		const bounds = chunkBounds(data.chunks), only = new Set(data.chunks.map((c) => `${c[0]},${c[1]}`));
		const blob = new Blob([scene!.reliefBmp(bounds, only)], { type: 'image/bmp' });
		lap('relief', start);
		return { result: { bounds, blob } };
	}
	case 'ray': return { result: scene && voxelRay(data.origin, data.dir, data.max, scene.solid) };
	case 'world': {
		const id = ++current;
		scene!.load(data.chunks);
		lap('chunks', start);
		if (data.reset || !loaded) {
			loaded = { sent: new Set() };
			port.postMessage({ type: 'clear', call });
		}
		// Up to the highest block, down to a little under the lowest surface: caves would cost 2 to 3 times the quads.
		const [low, high] = scene!.heights(data.chunks) ?? [0, -1];
		const { sent } = loaded, list = scene!.sections(data.chunks, low - 8, high, data.points);
		// Drop what left the window first, so GPU memory stays bounded however far the view travels.
		const keep = new Set(list.map(([sx, sy, sz]) => `${sx * 16},${sy * 16},${sz * 16}`)), drop = [...sent].filter((key) => !keep.has(key));
		for (const key of drop) { sent.delete(key); const [x, y, z] = key.split(',').map(Number); scene!.meshes.delete(`${x >> 4},${y >> 4},${z >> 4}`); }
		if (drop.length) port.postMessage({ type: 'drop', call, keys: drop });
		let slice = performance.now(), count = 0;
		start = performance.now();
		for (const [sx, sy, sz] of list) {
			const key = `${sx * 16},${sy * 16},${sz * 16}`;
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
