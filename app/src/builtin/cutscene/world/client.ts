// Page side of the world worker: file I/O only, everything heavy runs in worker.ts.
import type { SectionMesh } from '@/app/core/world/mesh';
import type { Bounds } from '@/app/core/world/region';
import type { Request } from './worker';

/** File access, injectable so a browser harness can stand in for Tauri. */
export type WorldIo = { stat(path: string): Promise<{ size: number; mtime: number } | undefined>; read(path: string): Promise<Uint8Array> };
export type WorldClient = ReturnType<typeof worldClient>;
type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void; section?: (mesh: SectionMesh) => void; clear?: () => void };

export function worldClient(io: WorldIo, jar: { path: string; version: string }) {
	const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
	const pending = new Map<number, Pending>();
	let next = 0, ready: Promise<void> | undefined;
	worker.onmessage = ({ data }) => {
		const call = pending.get(data.call ?? data.id);
		if (!call) return;
		if (data.type === 'section') call.section?.(data.mesh);
		else if (data.type === 'clear') call.clear?.();
		else {
			pending.delete(data.id);
			if (data.timings && Object.keys(data.timings).length) console.debug('[world]', data.timings);
			if (data.error) call.reject(new Error(data.error)); else call.resolve(data.result);
		}
	};
	function send<T>(request: Request, extra: Omit<Pending, 'resolve' | 'reject'> = {}, transfer: Transferable[] = []): Promise<T> {
		const id = ++next;
		return new Promise<T>((resolve, reject) => {
			pending.set(id, { resolve: resolve as (value: unknown) => void, reject, ...extra });
			worker.postMessage({ id, request }, transfer);
		});
	}
	function resources(): Promise<void> {
		// A failed attempt (no jar yet) is retried on the next load.
		ready ??= (async () => {
			const info = await io.stat(jar.path);
			if (!info) throw new Error('Minecraft client jar unavailable');
			const key = `${jar.version}:${info.size}:${info.mtime}`;
			if (await send<boolean>({ type: 'resources', key })) return;
			const bytes = await io.read(jar.path);
			await send({ type: 'resources', key, bytes }, {}, [bytes.buffer]);
		})().catch((e) => { ready = undefined; throw e; });
		return ready;
	}
	/** Hand the worker the region files of the area it lacks, or whose mtime changed. */
	async function regions(mapDir: string, { x0, z0, x1, z1 }: Bounds) {
		const keys: Record<string, string> = {}, paths: Record<string, string> = {};
		const found: Promise<void>[] = [];
		// shortcut: overworld only, add a cutscene dimension when someone needs it
		for (let rz = (z0 >> 4) - 1 >> 5; rz <= (z1 >> 4) + 1 >> 5; rz++) for (let rx = (x0 >> 4) - 1 >> 5; rx <= (x1 >> 4) + 1 >> 5; rx++) {
			const rr = `${rx},${rz}`, name = `r.${rx}.${rz}.mca`;
			// 26.x keeps the overworld under dimensions/; worlds saved by older versions have region/ at the root
			found.push((async () => {
				for (const path of [`${mapDir}/dimensions/minecraft/overworld/region/${name}`, `${mapDir}/region/${name}`]) {
					const info = await io.stat(path);
					if (info) { keys[rr] = `${path}@${info.mtime}`; paths[rr] = path; return; }
				}
				keys[rr] = '';
			})());
		}
		await Promise.all(found);
		const missing = await send<string[]>({ type: 'regions', keys });
		await Promise.all(missing.map(async (rr) => {
			const bytes = paths[rr] ? await io.read(paths[rr]) : new Uint8Array();
			await send({ type: 'region', rr, key: keys[rr], bytes }, {}, [bytes.buffer]);
		}));
	}
	async function prepare(mapDir: string, area: Bounds) {
		performance.mark('world-io');
		await resources();
		await regions(mapDir, area);
		performance.measure('world io', 'world-io');
	}
	return {
		/** Relief image of the area, one pixel per column. */
		async relief(mapDir: string, area: Bounds): Promise<Blob> {
			await prepare(mapDir, area);
			return send<Blob>({ type: 'relief', area });
		},
		/** One 16×16 RGBA layer per block texture, for the renderer's texture array. */
		async textures() { await resources(); return send<Uint8Array>({ type: 'textures' }); },
		/**
		 * Stream the section meshes of the area up to y1, nearest to `points` first. Without `reset`, sections already
		 * streamed are skipped, so raising y1 only sends the new ones. `clear` is called when the worker starts over.
		 */
		async world(mapDir: string, area: Bounds, y1: number, points: number[][], reset: boolean, section: (mesh: SectionMesh) => void, clear: () => void) {
			await prepare(mapDir, area);
			return send<'done' | 'cancelled'>({ type: 'world', area, y1, points, reset }, { section, clear });
		},
		dispose() { worker.terminate(); for (const call of pending.values()) call.reject(new Error('World view closed')); pending.clear(); },
	};
}
