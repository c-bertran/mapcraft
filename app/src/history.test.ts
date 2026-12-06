import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapData } from './core/mapFile';

// In-memory "disk" standing in for mapData; history registers its hook on it like in the app.
const disk = vi.hoisted(() => ({ data: undefined as unknown, failRead: false, hook: undefined as undefined | ((d: string, p: unknown, n: unknown) => void), pending: Promise.resolve() }));
vi.mock('./mapData', () => {
	const lock = <T>(fn: () => Promise<T>) => {
		const result = disk.pending.then(fn);
		disk.pending = result.then(() => {}, () => {});
		return result;
	};
	return {
	setBeforeSave: (fn: typeof disk.hook) => { disk.hook = fn; },
	loadMapData: async () => { if (disk.failRead) throw new Error('read failed'); return structuredClone(disk.data); },
	withMapDataLock: lock,
	saveMapDataUnlocked: async (_dir: string, next: unknown) => { disk.data = structuredClone(next); },
	saveMapData: (dir: string, next: unknown) => lock(async () => { disk.hook?.(dir, structuredClone(disk.data), next); disk.data = structuredClone(next); }),
}; });

import { saveMapData } from './mapData';
import { clearHistory, onRestore, redo, undo, HISTORY_LIMIT } from './history';

const map = (n: number): MapData => ({ version: 2, triggers: [], cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [], advancements: [], n } as unknown as MapData);
const n = () => (disk.data as { n: number }).n;
const save = (v: number) => saveMapData('/m', map(v));

describe('history', () => {
	beforeEach(() => { clearHistory(); disk.data = map(0); disk.failRead = false; });

	it('keeps the last 50 states', async () => {
		for (let i = 1; i <= HISTORY_LIMIT + 1; i++) await save(i);
		let count = 0;
		while (await undo()) count++;
		expect(count).toBe(HISTORY_LIMIT);
		expect(n()).toBe(1); // state 0 fell off the bottom
	});

	it('undoes and redoes in order, without pushing on restore', async () => {
		await save(1); await save(2);
		const seen = vi.fn(); onRestore(seen);
		await undo(); expect(n()).toBe(1);
		await undo(); expect(n()).toBe(0);
		expect(await undo()).toBe(false);
		await redo(); expect(n()).toBe(1);
		await redo(); expect(n()).toBe(2);
		expect(await redo()).toBe(false);
		await undo(); expect(n()).toBe(1); // undo stack was not polluted by the restores
		expect(seen).toHaveBeenCalledTimes(5);
	});

	it('clears redo on a new save', async () => {
		await save(1); await undo();
		await save(5);
		expect(await redo()).toBe(false);
	});

	it('ignores unchanged saves', async () => {
		await save(0);
		expect(await undo()).toBe(false);
	});

	it('preserves redo history when a restore read fails', async () => {
		await save(1); await save(2); await undo();
		disk.failRead = true;
		await expect(undo()).rejects.toThrow('read failed');
		disk.failRead = false;
		expect(await redo()).toBe(true);
		expect(n()).toBe(2);
	});

	it('serializes a pending save and undo in request order', async () => {
		const saving = save(1);
		const restoring = undo();
		await saving;
		expect(await restoring).toBe(true);
		expect(n()).toBe(0);
		expect(await redo()).toBe(true);
		expect(n()).toBe(1);
	});
});
