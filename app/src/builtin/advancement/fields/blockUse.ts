import { prune, type Obj } from './shape';
import type { Item, Location } from './types';

// item_used_on_block / any_block_use `location`: a list of loot conditions, a single one or an all_of wrapper (vanilla).
const LOC = 'minecraft:location_check', TOOL = 'minecraft:match_tool', BLOCK = 'minecraft:match_block', ALL = 'minecraft:all_of';
type Term = Obj & { type?: string };

export function termsOf(v: unknown): Term[] {
	const list = Array.isArray(v) ? v as Term[] : v && typeof v === 'object' ? [v as Term] : [];
	return list.flatMap((t) => t.type === ALL && Array.isArray(t.terms) ? t.terms as Term[] : [t]);
}

export const locationOf = (v: unknown): Location | undefined => {
	const terms = termsOf(v);
	const loc = terms.find((t) => t.type === LOC), m = terms.find((t) => t.type === BLOCK);
	return (loc?.predicate as Location | undefined) ?? (m && prune({ block: prune({ blocks: m.blocks, state: m.state }) }) as Location | undefined);
};
export const toolOf = (v: unknown): Item | undefined => termsOf(v).find((t) => t.type === TOOL)?.predicate as Item | undefined;

/** Sets (or drops, when empty) the predicate of one condition type; the other conditions stay as they are. */
function setTerm(v: unknown, type: string, predicate: unknown, drop: string[] = []): Term[] | undefined {
	const terms = termsOf(v).filter((t) => !drop.includes(t.type ?? ''));
	const i = terms.findIndex((t) => t.type === type);
	const p = prune((predicate ?? {}) as Obj);
	const next = i < 0 ? (p ? [...terms, { type, predicate: p }] : terms) : p ? terms.map((t, j) => j === i ? { ...t, predicate: p } : t) : terms.filter((_, j) => j !== i);
	return next.length ? next : undefined;
}
export const setLocation = (v: unknown, p: Location | undefined) => setTerm(v, LOC, p, [BLOCK]);
export const setTool = (v: unknown, p: Item | undefined) => setTerm(v, TOOL, p);
