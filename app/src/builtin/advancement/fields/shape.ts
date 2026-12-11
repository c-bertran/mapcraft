export type Obj = Record<string, unknown>;

const empty = (v: unknown): boolean =>
	v === undefined || v === null || v === '' ||
	(Array.isArray(v) ? v.length === 0 : typeof v === 'object' && v !== null && Object.keys(v).length === 0);

export const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Drops unset values (0 and false are real values); an object left empty becomes undefined. */
export function prune<T extends Obj>(o: T): T | undefined {
	const out = Object.fromEntries(Object.entries(o).filter(([, v]) => !empty(v)));
	return empty(out) ? undefined : out as T;
}

export const setKey = <T extends Obj>(o: T | undefined, key: keyof T & string, v: unknown): T | undefined =>
	prune({ ...o, [key]: v } as T);

/** A list of predicates: empty entries are dropped, an empty list becomes undefined. */
export function pruneList<T extends Obj>(rows: T[]): T[] | undefined {
	const out = rows.map(prune).filter((r): r is T => r !== undefined);
	return out.length ? out : undefined;
}

/** Text of a raw JSON field: '' = unset, otherwise it must be a JSON object. */
export function parseJsonObject(text: string): { value?: Obj, error?: 'json' | 'object' } {
	if (!text.trim()) return {};
	try {
		const v: unknown = JSON.parse(text);
		return typeof v === 'object' && v !== null && !Array.isArray(v) ? { value: prune(v as Obj) } : { error: 'object' };
	} catch { return { error: 'json' }; }
}
