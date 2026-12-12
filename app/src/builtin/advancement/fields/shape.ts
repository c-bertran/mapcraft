export type Obj = Record<string, unknown>;

const empty = (v: unknown): boolean =>
	v === undefined || v === null || v === '' ||
	(Array.isArray(v) ? v.length === 0 : typeof v === 'object' && Object.keys(v).length === 0);

export const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

// 0 and false are real values; an object left empty becomes undefined.
export function prune<T extends Obj>(o: T): T | undefined {
	const out = Object.fromEntries(Object.entries(o).filter(([, v]) => !empty(v)));
	return empty(out) ? undefined : out as T;
}

export const setKey = <T extends Obj>(o: T | undefined, key: string, v: unknown): T | undefined =>
	prune({ ...o, [key]: v } as T);

export function parseJsonObject(text: string): { value?: Obj, error?: 'json' | 'object' } {
	if (!text.trim()) return {};
	try {
		const v: unknown = JSON.parse(text);
		return typeof v === 'object' && v !== null && !Array.isArray(v) ? { value: prune(v as Obj) } : { error: 'object' };
	} catch {
		return { error: 'json' };
	}
}
