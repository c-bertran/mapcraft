import { loadMapData, saveMapDataUnlocked, setBeforeSave, withMapDataLock } from './mapData';
import { stringifyMap, type MapData } from './core/mapFile';

export const HISTORY_LIMIT = 50;

let dir = '';
let undos: MapData[] = [];
let redos: MapData[] = [];
const listeners = new Set<() => void>();

const push = (stack: MapData[], d: MapData) => { stack.push(d); if (stack.length > HISTORY_LIMIT) stack.shift(); };

// Unchanged saves (autosaves) are not recorded.
setBeforeSave((mapDir, prev, next) => {
	if (mapDir !== dir) { dir = mapDir; undos = []; redos = []; }
	if (stringifyMap(prev) === stringifyMap(next)) return;
	push(undos, prev);
	redos = [];
});

/** Editors call this on mount to reload their copy when undo/redo restores a state. Returns the unsubscribe. */
export const onRestore = (cb: () => void): (() => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

function restore(back: boolean): Promise<boolean> {
	return withMapDataLock(async () => {
		if (!dir) return false;
		const from = back ? undos : redos;
		const to = back ? redos : undos;
		const target = from.pop();
		if (!target) return false;
		let current: MapData | undefined;
		try {
			current = await loadMapData(dir);
			push(to, current);
			await saveMapDataUnlocked(dir, target, false);
		} catch (e) {
			from.push(target);
			if (current) to.pop();
			throw e;
		}
		listeners.forEach((cb) => cb());
		return true;
	});
}

/** false when there is nothing to undo. */
export const undo = (): Promise<boolean> => restore(true);
export const redo = (): Promise<boolean> => restore(false);
export const clearHistory = (): void => { undos = []; redos = []; dir = ''; };
