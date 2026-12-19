import type { SectionMesh } from '@/app/core/world/mesh';
import type { Bounds } from '@/app/core/world/region';
import type { Request } from './worker';

type WorldIo = { stat(path: string): Promise<{ size: number; mtime: number } | undefined>; read(path: string): Promise<Uint8Array> };
export type WorldClient = ReturnType<typeof worldClient>;
type Pending = {
	resolve: (value: unknown) => void;
	reject: (error: Error) => void;
	section?: (mesh: SectionMesh) => void;
	clear?: () => void;
	drop?: (keys: string[]) => void;
};

export function worldClient(io: WorldIo, jar: { path: string; version: string; defaults?: Record<string, string> }) {
	const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
	const pending = new Map<number, Pending>();
	let next = 0;
	let ready: Promise<void> | undefined;
	worker.onmessage = ({ data }) => {
		const call = pending.get(data.call ?? data.id);
		if (!call) {
			return;
		}
		if (data.type === 'section') {
			call.section?.(data.mesh);
		} else if (data.type === 'clear') {
			call.clear?.();
		} else if (data.type === 'drop') {
			call.drop?.(data.keys);
		} else {
			pending.delete(data.id);
			if (data.timings && Object.keys(data.timings).length) {
				console.debug('[world]', data.timings);
			}
			if (data.error) {
				call.reject(new Error(data.error));
			} else {
				call.resolve(data.result);
			}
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
		ready ??= (async () => {
			const info = await io.stat(jar.path);
			if (!info) throw new Error('Minecraft client jar unavailable');
			const key = `${jar.version}:${info.size}:${info.mtime}`;
			if (await send<boolean>({ type: 'resources', key, defaults: jar.defaults })) return;
			const bytes = await io.read(jar.path);
			await send({ type: 'resources', key, bytes, defaults: jar.defaults }, {}, [bytes.buffer]);
		})().catch((e) => {
			ready = undefined;
			throw e;
		});
		return ready;
	}
	async function regions(mapDir: string, chunks: number[][]) {
		const keys: Record<string, string> = {};
		const paths: Record<string, string> = {};
		const wanted = new Set<string>();
		for (const [cx, cz] of chunks) {
			for (const dz of [-1, 1]) {
				for (const dx of [-1, 1]) {
					wanted.add(`${(cx + dx) >> 5},${(cz + dz) >> 5}`);
				}
			}
		}
		const find = async (rr: string) => {
			const [rx, rz] = rr.split(',');
			const name = `r.${rx}.${rz}.mca`;
			keys[rr] = '';
			for (const path of [`${mapDir}/dimensions/minecraft/overworld/region/${name}`, `${mapDir}/region/${name}`]) {
				const info = await io.stat(path);
				if (info) {
					keys[rr] = `${path}@${info.mtime}`;
					paths[rr] = path;
					return;
				}
			}
		};
		await Promise.all([...wanted].map(find));
		const missing = await send<string[]>({ type: 'regions', keys });
		await Promise.all(missing.map(async (rr) => {
			const bytes = paths[rr] ? await io.read(paths[rr]) : new Uint8Array();
			await send({ type: 'region', rr, key: keys[rr], bytes }, {}, [bytes.buffer]);
		}));
	}
	async function prepare(mapDir: string, chunks: number[][]) {
		performance.mark('world-io');
		await resources();
		await regions(mapDir, chunks);
		performance.measure('world io', 'world-io');
	}
	return {
		async relief(mapDir: string, chunks: number[][]) {
			await prepare(mapDir, chunks);
			return send<{ bounds: Bounds; blob: Blob }>({ type: 'relief', chunks });
		},
		async textures() {
			await resources();
			return send<Uint8Array>({ type: 'textures' });
		},
		async world(
			mapDir: string,
			chunks: number[][],
			points: number[][],
			reset: boolean,
			on: { section: (mesh: SectionMesh) => void; clear: () => void; drop: (keys: string[]) => void },
		) {
			await prepare(mapDir, chunks);
			return send<'done' | 'cancelled'>({ type: 'world', chunks, points, reset }, on);
		},
		ray(origin: number[], dir: number[], max: number) {
			return send<{ block: number[]; face: number[]; t: number } | undefined>({ type: 'ray', origin, dir, max });
		},
		dispose() {
			worker.terminate();
			for (const call of pending.values()) {
				call.reject(new Error('World view closed'));
			}
			pending.clear();
		},
	};
}
