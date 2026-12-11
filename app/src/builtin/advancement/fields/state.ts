import type { State } from './types';

export interface StateRow { key: string, range: boolean, value: string, min: string, max: string }

export const rowsOf = (s: State | undefined): StateRow[] => Object.entries(s ?? {}).map(([key, v]) =>
	typeof v === 'string'
		? { key, range: false, value: v, min: '', max: '' }
		: { key, range: true, value: '', min: v.min ?? '', max: v.max ?? '' });

/** Rows still being typed (no key, no value) are left out. */
export function stateOf(rows: StateRow[]): State | undefined {
	const out: State = {};
	for (const r of rows) {
		const key = r.key.trim(), value = r.value.trim(), min = r.min.trim(), max = r.max.trim();
		if (!key) continue;
		if (!r.range) { if (value) out[key] = value; }
		else if (min || max) out[key] = { ...(min ? { min } : {}), ...(max ? { max } : {}) };
	}
	return Object.keys(out).length ? out : undefined;
}
