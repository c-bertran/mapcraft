import { prune } from './shape';
import type { Effects, MobEffect } from './types';

export type EffectRow = MobEffect & { id: string };

export const rowsOf = (e: Effects | undefined): EffectRow[] => Object.entries(e ?? {}).map(([id, p]) => ({ ...p, id }));

/** An effect with no condition ({}) means "has the effect", so it stays; rows with no id yet are left out. */
export function effectsOf(rows: EffectRow[]): Effects | undefined {
	const out: Effects = {};
	for (const { id, ...p } of rows) if (id.trim()) out[id.trim()] = prune(p) ?? {};
	return Object.keys(out).length ? out : undefined;
}
