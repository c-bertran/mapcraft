import type { CondField } from '../../triggers/triggers';
import type { Obj } from '../../fields/shape';

export type Requirements = 'all' | 'any' | string[][];
export type Mode = 'all' | 'any' | 'custom';

export const NAME = /^[a-z0-9_]{1,32}$/;
// These fire on every matching state change, not once: a detector on them needs a limit.
export const STATE_TRIGGERS = ['inventory_changed', 'location', 'tick', 'enter_block', 'effects_changed'];

export const nameError = (name: string, taken: string[], self?: string): 'format' | 'taken' | undefined => {
	if (!NAME.test(name)) return 'format';
	return name !== self && taken.includes(name) ? 'taken' : undefined;
};

export function uniqueName(base: string, taken: string[]): string {
	const b = base.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 28) || 'criterion';
	let n = b;
	for (let i = 2; taken.includes(n); i++) n = `${b}_${i}`;
	return n;
}

const leaf = (v: unknown): string => {
	if (typeof v === 'string') return v.replace(/^#?minecraft:/, '');
	if (typeof v === 'number' || typeof v === 'boolean') return String(v);
	if (typeof v === 'object' && v !== null) return Object.values(v).map(leaf).find(Boolean) ?? '';
	return '';
};

export const firstSet = (conditions: Obj | undefined, fields: CondField[]): string =>
	fields.filter((f) => f.key !== 'player').map((f) => leaf(conditions?.[f.key])).find(Boolean) ?? '';

export interface Split { open: CondField[], more: CondField[], player?: CondField, raw: string[] }

// Progressive disclosure: the required (else the first) non-player field and the set ones are open, the rest folded.
export function split(fields: CondField[], conditions: Obj | undefined): Split {
	const rest = fields.filter((f) => f.key !== 'player');
	const must = rest.filter((f) => f.required);
	const first = must.length ? must : rest.slice(0, 1);
	const shown = (f: CondField) => first.includes(f) || conditions?.[f.key] !== undefined;
	return {
		open: rest.filter(shown),
		more: rest.filter((f) => !shown(f)),
		player: fields.find((f) => f.key === 'player'),
		raw: Object.keys(conditions ?? {}).filter((k) => !fields.some((f) => f.key === k))
	};
}

export const modeOf = (r: Requirements): Mode => (r === 'all' || r === 'any' ? r : 'custom');

export function withMode(r: Requirements, mode: Mode, names: string[]): Requirements {
	if (mode !== 'custom') return mode;
	if (Array.isArray(r)) return r;
	return r === 'all' ? names.map((n) => [n]) : [[...names]];
}

export const renameIn = (r: Requirements, from: string, to: string): Requirements =>
	Array.isArray(r) ? r.map((g) => g.map((n) => n === from ? to : n)) : r;

// Emptied groups go; no group left falls back to all.
export function removeFrom(r: Requirements, name: string): Requirements {
	if (!Array.isArray(r)) return r;
	const g = r.map((x) => x.filter((n) => n !== name)).filter((x) => x.length);
	return g.length ? g : 'all';
}

export function toggleIn(r: string[][], i: number, name: string): string[][] {
	const g = r[i].includes(name) ? r[i].filter((n) => n !== name) : [...r[i], name];
	return g.length ? r.map((x, j) => j === i ? g : x) : r.filter((_, j) => j !== i);
}

export const unused = (r: string[][], names: string[]): string[] => names.filter((n) => !r.some((g) => g.includes(n)));
export const addGroup = (r: string[][], names: string[]): string[][] => [...r, [unused(r, names)[0] ?? names[0]]];
