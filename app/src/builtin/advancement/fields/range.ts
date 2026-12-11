export type Range = number | { min?: number, max?: number };
export interface RangeDraft { range: boolean, min: number | '', max: number | '' }

/** What an input emitted (number or raw text) as a number, '' when it is not one. */
export function toNum(v: string | number, integer: boolean): number | '' {
	const n = typeof v === 'number' ? v : v.trim() === '' ? NaN : Number(v);
	return Number.isFinite(n) ? (integer ? Math.trunc(n) : n) : '';
}

export function draftOf(v: Range | undefined): RangeDraft {
	if (typeof v === 'number') return { range: false, min: v, max: '' };
	if (v) return { range: true, min: v.min ?? '', max: v.max ?? '' };
	return { range: false, min: '', max: '' };
}

/** A zero is a real value; nothing typed is undefined. */
export function rangeOf(d: RangeDraft): Range | undefined {
	if (!d.range) return d.min === '' ? undefined : d.min;
	if (d.min === '' && d.max === '') return undefined;
	return { ...(d.min === '' ? {} : { min: d.min }), ...(d.max === '' ? {} : { max: d.max }) };
}
