import { prune, type Obj } from './shape';

const LOC = 'minecraft:location_check';
const TOOL = 'minecraft:match_tool';
const BLOCK = 'minecraft:match_block';
const ALL = 'minecraft:all_of';
type Term = Obj & { type?: string };

// A list of loot conditions, a single one or the vanilla all_of wrapper.
export function termsOf(v: unknown): Term[] {
	const list = Array.isArray(v) ? v as Term[] : v && typeof v === 'object' ? [v as Term] : [];
	return list.flatMap((t) => t.type === ALL && Array.isArray(t.terms) ? t.terms as Term[] : [t]);
}

export function locationOf(v: unknown): Obj | undefined {
	const terms = termsOf(v);
	const loc = terms.find((t) => t.type === LOC);
	const block = terms.find((t) => t.type === BLOCK);
	return (loc?.predicate as Obj | undefined) ?? (block && prune({ block: prune({ blocks: block.blocks, state: block.state }) }));
}

export const toolOf = (v: unknown): Obj | undefined => termsOf(v).find((t) => t.type === TOOL)?.predicate as Obj | undefined;

function setTerm(v: unknown, type: string, predicate: unknown, drop: string[] = []): Term[] | undefined {
	const terms = termsOf(v).filter((t) => !drop.includes(t.type ?? ''));
	const i = terms.findIndex((t) => t.type === type);
	const p = prune((predicate ?? {}) as Obj);
	let next = terms;
	if (i < 0 && p) next = [...terms, { type, predicate: p }];
	if (i >= 0) next = p ? terms.map((t, j) => j === i ? { ...t, predicate: p } : t) : terms.filter((_, j) => j !== i);
	return next.length ? next : undefined;
}

export const setLocation = (v: unknown, p: unknown) => setTerm(v, LOC, p, [BLOCK]);
export const setTool = (v: unknown, p: unknown) => setTerm(v, TOOL, p);
