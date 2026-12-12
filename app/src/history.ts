import { loadMapData, saveMapDataUnlocked, setBeforeSave, withMapDataLock } from './mapData';
import { stringifyMap, type MapData } from './core/mapFile';

const HISTORY_LIMIT = 50;

let dir = '';
let undos: MapData[] = [];
let redos: MapData[] = [];
const listeners = new Set<() => void>();

function push(stack: MapData[], d: MapData) {
	stack.push(d);
	if (stack.length > HISTORY_LIMIT) stack.shift();
}

setBeforeSave((mapDir, prev, next) => {
	if (mapDir !== dir) {
		dir = mapDir;
		undos = [];
		redos = [];
	}
	if (stringifyMap(prev) === stringifyMap(next)) return;
	push(undos, prev);
	redos = [];
});

export const onRestore = (cb: () => void): (() => void) => {
	listeners.add(cb);
	return () => {
		listeners.delete(cb);
	};
};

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

export const undo = (): Promise<boolean> => restore(true);
export const redo = (): Promise<boolean> => restore(false);
export const clearHistory = (): void => {
	undos = [];
	redos = [];
	dir = '';
};
