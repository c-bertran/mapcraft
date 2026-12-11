import type { Ids } from './types';

export interface TagRow { id: Ids | undefined, expected: boolean }
export interface DamageTag { id: Ids, expected: boolean }

export const rowsOf = (tags: DamageTag[] | undefined): TagRow[] => (tags ?? []).map((t) => ({ ...t }));

/** A row with no id yet is left out; `expected` is required by the game. */
export function tagsOf(rows: TagRow[]): DamageTag[] | undefined {
	const out = rows.filter((r): r is DamageTag => r.id !== undefined && r.id.length > 0);
	return out.length ? out.map((r) => ({ id: r.id, expected: r.expected })) : undefined;
}
