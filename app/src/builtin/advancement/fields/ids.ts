import type { Ids } from './types';

export const idsOf = (v: Ids | undefined): string[] => Array.isArray(v) ? v : v ? [v] : [];

/** One id stays a plain string; `single` keeps the last one added. */
export const idsValue = (ids: string[], single?: boolean): Ids | undefined =>
	!ids.length ? undefined : single || ids.length === 1 ? ids[ids.length - 1] : ids;

/** The game only takes a #tag alone, never inside a list. */
export const tagInList = (ids: string[]): boolean => ids.length > 1 && ids.some((i) => i.startsWith('#'));
