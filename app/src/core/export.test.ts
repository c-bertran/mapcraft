import { describe, expect, it } from 'vitest';
import { unzipSync } from 'fflate';
import { CHUNK_SIZE, exportMap, selectFiles } from './export';

const MB = 1024 * 1024;

function fill(seed: number, size: number, repetitive: boolean): Uint8Array {
	const b = new Uint8Array(size);
	let x = seed | 1;
	for (let i = 0; i < size; i++) {
		if (repetitive) b[i] = (i >> 4) & 7;
		else {
			x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
			b[i] = x & 255;
		}
	}
	return b;
}

function sum(chunks: Iterable<Uint8Array>): number {
	let h = 2166136261;
	for (const c of chunks) for (let i = 0; i < c.length; i++) h = Math.imul(h ^ c[i], 16777619) >>> 0;
	return h;
}

// Big files are generated chunk by chunk (seed continues per chunk), never whole.
function* bigChunks(seed: number, repetitive: boolean): Generator<Uint8Array> {
	for (let i = 0; i < 10; i++) yield fill(seed + i, MB, repetitive);
}

const small: Record<string, string> = {
	'level.dat': 'level',
	'datapacks/mapcraft/pack.mcmeta': '{"pack":{}}',
	'region/notes.txt': 'hello '.repeat(100),
};
const big: Record<string, [number, boolean]> = {
	'region/r.0.0.mca': [1, false],
	'region/r.0.1.mca': [2, false],
	'region/r.1.0.mca': [3, false],
	'region/r.1.1.mca': [4, false],
	'data/big.dat': [5, true],
};

describe('selectFiles', () => {
	it('drops editor and lock files only', () => {
		expect(selectFiles(['level.dat', 'session.lock', 'mapcraft.yaml', 'resources.zip', 'datapacks/mapcraft/a'])).toEqual([
			'level.dat', 'resources.zip', 'datapacks/mapcraft/a',
		]);
	});
	it('drops the editor packs, keeps the runtime ones', () => {
		const keep = ['datapacks/mapcraft/a', 'datapacks/mapcraft-data/b', 'data/mapcraft/command_storage.dat', 'region/r.0.0.mca'];
		const drop = ['datapacks/mapcraft-editor/pack.mcmeta', 'datapacks/mapcraft-editor/data/x', 'datapacks/mapcraft-editor-data/data/y',
			'dimensions/mapcraft_editor/buffer/region/r.0.0.mca', 'data/mapcraft_editor/command_storage.dat', 'generated/mapcraft_editor/structure/clip/p1/0_0_0.nbt'];
		expect(selectFiles([...keep, ...drop])).toEqual(keep);
	});
});

describe('exportMap', () => {
	it('streams ~50 MB with bounded buffering', async () => {
		const files = [...Object.keys(small), ...Object.keys(big)];
		let produced = 0;
		let written = 0;
		let inFlight = 0;
		let maxInFlight = 0;
		let maxLagChunks = 0;
		const out: Uint8Array[] = [];
		const reader = {
			async *openChunks(path: string): AsyncGenerator<Uint8Array, void, unknown> {
				if (small[path] !== undefined) { yield new TextEncoder().encode(small[path]); return; }
				const [seed, rep] = big[path];
				const base = produced - written;
				for (const c of bigChunks(seed, rep)) {
					produced += c.length;
					// stored files: output ~ input, so unwritten input = chunks held in memory
					if (!rep) maxLagChunks = Math.max(maxLagChunks, (produced - written - base) / CHUNK_SIZE);
					yield c;
				}
			},
		};
		const sink = {
			async write(c: Uint8Array) {
				maxInFlight = Math.max(maxInFlight, ++inFlight);
				await new Promise((r) => setTimeout(r, 0));
				written += c.length;
				out.push(c.slice());
				inFlight--;
			},
			async close() {},
		};

		const t = Date.now();
		await exportMap(files, reader, sink);
		console.log(`export ${Date.now() - t} ms, peak buffered chunks ${maxLagChunks}`);

		expect(maxInFlight).toBe(1);
		expect(maxLagChunks).toBeLessThanOrEqual(3);

		const total = out.reduce((n, c) => n + c.length, 0);
		const zipped = new Uint8Array(total);
		let off = 0;
		for (const c of out) { zipped.set(c, off); off += c.length; }
		out.length = 0;
		const entries = unzipSync(zipped);

		expect(Object.keys(entries).sort()).toEqual([...files].sort());
		expect(new TextDecoder().decode(entries['level.dat'])).toBe('level');
		expect(entries['region/r.0.0.mca'].length).toBe(10 * MB);
		expect(sum([entries['region/r.1.1.mca']])).toBe(sum(bigChunks(4, false)));
		expect(sum([entries['data/big.dat']])).toBe(sum(bigChunks(5, true)));
		expect(total).toBeLessThan(45 * MB); // repetitive file was deflated
	}, 20000);
});
