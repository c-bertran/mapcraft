import type { CondField } from '../../triggers/triggers';
import { parseJsonObject, prune, setKey, type Obj } from '../../fields/shape';

// Pure logic of the criteria form and the requirements; the Vue files only call it.
export type Requirements = 'all' | 'any' | string[][];
export type Mode = 'all' | 'any' | 'custom';
export { parseJsonObject as parseRaw };

export const NAME = /^[a-z0-9_]{1,32}$/;
/** Triggers that fire on every matching state change, not once: a detector on them needs a limit. */
export const STATE_TRIGGERS = ['inventory_changed', 'location', 'tick', 'enter_block', 'effects_changed'];

/** Name error of a criterion (`self` = its current name, allowed), or undefined when valid. */
export const nameError = (name: string, taken: string[], self?: string): 'format' | 'taken' | undefined =>
	!NAME.test(name) ? 'format' : name !== self && taken.includes(name) ? 'taken' : undefined;

/** snake_case of a trigger, suffixed _2, _3... until it is not in `taken`. */
export function uniqueName(base: string, taken: string[]): string {
	const b = base.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 28) || 'criterion';
	let n = b, i = 2;
	while (taken.includes(n)) n = `${b}_${i++}`;
	return n;
}

const leaf = (v: unknown): string => {
	if (typeof v === 'string') return v.replace(/^#?minecraft:/, '');
	if (typeof v === 'number' || typeof v === 'boolean') return String(v);
	if (Array.isArray(v)) return v.map(leaf).find(Boolean) ?? '';
	if (typeof v === 'object' && v !== null) return Object.values(v).map(leaf).find(Boolean) ?? '';
	return '';
};
/** First set non-player field of the trigger, as a short value ("zombie"); '' when none. */
export const firstSet = (conditions: Obj | undefined, fields: CondField[]): string =>
	fields.filter((f) => f.key !== 'player').map((f) => leaf(conditions?.[f.key])).find(Boolean) ?? '';

export interface Split { open: CondField[], more: CondField[], player?: CondField, raw: string[] }
/** Progressive disclosure: required (else the first) non-player field open, set ones too, the rest folded. */
export function split(fields: CondField[], conditions: Obj | undefined): Split {
	const rest = fields.filter((f) => f.key !== 'player');
	const must = rest.filter((f) => f.required);
	const first = must.length ? must : rest.slice(0, 1);
	const isSet = (f: CondField) => conditions?.[f.key] !== undefined;
	return {
		open: rest.filter((f) => first.includes(f) || isSet(f)),
		more: rest.filter((f) => !first.includes(f) && !isSet(f)),
		player: fields.find((f) => f.key === 'player'),
		raw: Object.keys(conditions ?? {}).filter((k) => !fields.some((f) => f.key === k))
	};
}

/** Sets one condition; empty values are pruned, an empty result is undefined. */
export const setCondition = (conditions: Obj | undefined, key: string, value: unknown): Obj | undefined => setKey(conditions, key, value);

/** Conditions after a trigger change: keys the new trigger lacks are dropped only when empty (raw ones stay). */
export const keepConditions = (conditions: Obj | undefined): Obj | undefined => prune(conditions ?? {});

export function modeOf(r: Requirements): Mode {
	return r === 'all' || r === 'any' ? r : 'custom';
}
/** Requirements for a mode, from the current ones: custom starts from the groups all/any mean. */
export function withMode(r: Requirements, mode: Mode, names: string[]): Requirements {
	if (mode !== 'custom') return mode;
	return Array.isArray(r) ? r : r === 'all' ? names.map((n) => [n]) : [[...names]];
}
export const renameIn = (r: Requirements, from: string, to: string): Requirements => Array.isArray(r) ? r.map((g) => g.map((n) => n === from ? to : n)) : r;
/** Removes a criterion; emptied groups go, no group left falls back to all. */
export function removeFrom(r: Requirements, name: string): Requirements {
	if (!Array.isArray(r)) return r;
	const g = r.map((x) => x.filter((n) => n !== name)).filter((x) => x.length);
	return g.length ? g : 'all';
}
/** Adds or removes a criterion in group `i`; a group left empty is removed. */
export function toggleIn(r: string[][], i: number, name: string): string[][] {
	const g = r[i].includes(name) ? r[i].filter((n) => n !== name) : [...r[i], name];
	return g.length ? r.map((x, j) => j === i ? g : x) : r.filter((_, j) => j !== i);
}
/** A new group, starting with a criterion that is in no group (else the first one). */
export const addGroup = (r: string[][], names: string[]): string[][] => [...r, [names.find((n) => !r.some((g) => g.includes(n))) ?? names[0]]];
export const unused = (r: string[][], names: string[]): string[] => names.filter((n) => !r.some((g) => g.includes(n)));
