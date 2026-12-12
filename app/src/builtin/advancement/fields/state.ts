export type State = Record<string, string | { min?: string, max?: string }>;
export interface StateRow { key: string, range: boolean, value: string, min: string, max: string }

export const rowsOf = (s: State | undefined): StateRow[] => Object.entries(s ?? {}).map(([key, v]) =>
	typeof v === 'string'
		? { key, range: false, value: v, min: '', max: '' }
		: { key, range: true, value: '', min: v.min ?? '', max: v.max ?? '' });

export function stateOf(rows: StateRow[]): State | undefined {
	const out: State = {};
	for (const r of rows) {
		const key = r.key.trim();
		const [value, min, max] = [r.value, r.min, r.max].map((s) => s.trim());
		if (!key) continue;
		if (!r.range && value) out[key] = value;
		if (r.range && (min || max)) out[key] = { ...(min ? { min } : {}), ...(max ? { max } : {}) };
	}
	return Object.keys(out).length ? out : undefined;
}
