import type { Edge, Node } from '@vue-flow/core';
import { nextId, type Line, type Npc } from './logic';

// Node ids: `start` and `l<line id>`. Handles: `in` on a line; `e<i>` / `e+` (a new entry) on the start;
// `c<j>` / `c+` (a new choice) and `next` (the line after, or the fallback when no choice shows) on a line.
export const START = 'start';
export const IN = 'in';
export const NEXT = 'next';
export const ADD_ENTRY = 'e+';
export const ADD_CHOICE = 'c+';
export const lineNode = (id: number) => `l${id}`;
export const lineOf = (node: string) => (/^l\d+$/.test(node) ? Number(node.slice(1)) : undefined);

export type Pos = { x: number; y: number };
export type Data = { line?: number };

const COL = 300;
const GAP = 40;
const ROW = 24;
// Rough heights, to stack the nodes laid out automatically: header + text + one row per port.
const heightOf = (l?: Line, entries = 0) => (l ? 84 + ROW * (l.choices.length + 2) : 40 + ROW * (entries + 1));

const targets = (l: Line) => [...l.choices.map((c) => c.next), l.next].filter((t): t is number => t !== undefined);

/** Where each node is drawn: its stored position, or columns by distance from the start for the ones without one. */
export function layout(npc: Npc): Map<string, Pos> {
	const byId = new Map(npc.lines.map((l) => [l.id, l]));
	const depth = new Map<number, number>();
	const order: number[] = [];
	const todo: [number, number][] = (npc.entries.length ? npc.entries.map((e) => e.line) : npc.lines.slice(0, 1).map((l) => l.id)).map((id) => [id, 1]);
	for (let i = 0; i < todo.length; i++) {
		const [id, d] = todo[i];
		const l = byId.get(id);
		if (!l || depth.has(id)) continue;
		depth.set(id, d);
		order.push(id);
		for (const t of targets(l)) todo.push([t, d + 1]);
	}
	const lost = npc.lines.filter((l) => !depth.has(l.id));
	const last = Math.max(0, ...depth.values()) + 1;
	for (const l of lost) {
		depth.set(l.id, last);
		order.push(l.id);
	}
	const out = new Map<string, Pos>([[START, npc.start ?? { x: 0, y: 0 }]]);
	const fill = new Map<number, number>();
	for (const id of order) {
		const l = byId.get(id)!;
		const d = depth.get(id)!;
		const y = fill.get(d) ?? 0;
		fill.set(d, y + heightOf(l) + GAP);
		out.set(lineNode(id), l.x !== undefined && l.y !== undefined ? { x: l.x, y: l.y } : { x: d * COL, y });
	}
	return out;
}

export function toGraph(npc: Npc): { nodes: Node<Data>[]; edges: Edge[] } {
	const at = layout(npc);
	const nodes: Node<Data>[] = [
		{ id: START, type: 'start', position: at.get(START)!, data: {}, deletable: false },
		...npc.lines.map((l) => ({ id: lineNode(l.id), type: 'line', position: at.get(lineNode(l.id))!, data: { line: l.id } })),
	];
	const has = new Set(npc.lines.map((l) => l.id));
	const edge = (id: string, source: string, sourceHandle: string, to: number, cls: string): Edge[] => has.has(to)
		? [{ id, source, sourceHandle, target: lineNode(to), targetHandle: IN, class: cls }]
		: [];
	const edges = [
		...npc.entries.flatMap((e, i) => edge(`e:${i}`, START, `e${i}`, e.line, 'entry')),
		...npc.lines.flatMap((l) => [
			...l.choices.flatMap((c, j) => (c.next === undefined ? [] : edge(`c:${l.id}:${j}`, lineNode(l.id), `c${j}`, c.next, 'choice'))),
			...(l.next === undefined ? [] : edge(`n:${l.id}`, lineNode(l.id), NEXT, l.next, l.choices.length ? 'next alt' : 'next')),
		]),
	];
	return { nodes, edges };
}

/** Links the port `handle` of `source` to the line node `target`; false when that link makes no sense. */
export function connect(npc: Npc, source: string, handle: string | null | undefined, target: string, newChoice: string): boolean {
	const to = lineOf(target);
	if (to === undefined || source === target || !npc.lines.some((l) => l.id === to)) return false;
	if (source === START) {
		if (handle === ADD_ENTRY) npc.entries.push({ line: to });
		else if (handle && /^e\d+$/.test(handle) && npc.entries[Number(handle.slice(1))]) npc.entries[Number(handle.slice(1))].line = to;
		else return false;
		return true;
	}
	const l = npc.lines.find((x) => x.id === lineOf(source));
	if (!l) return false;
	if (handle === NEXT) l.next = to;
	else if (handle === ADD_CHOICE) l.choices.push({ text: newChoice, next: to, effects: [] });
	else if (handle && /^c\d+$/.test(handle) && l.choices[Number(handle.slice(1))]) l.choices[Number(handle.slice(1))].next = to;
	else return false;
	return true;
}

/** Removes the link of an edge: an entry goes away (it needs a line), a choice or next then ends the talk. */
export function unlink(npc: Npc, edge: string) {
	const [kind, a, b] = edge.split(':');
	if (kind === 'e') npc.entries.splice(Number(a), 1);
	const l = npc.lines.find((x) => x.id === Number(a));
	if (kind === 'n' && l) delete l.next;
	if (kind === 'c' && l?.choices[Number(b)]) delete l.choices[Number(b)].next;
}

/** A new line at `at`, linked from the port `handle` of `source` when given. */
export function addLine(npc: Npc, text: string, at: Pos, from?: { source: string; handle?: string | null }, newChoice = ''): Line {
	const l: Line = { id: nextId(npc.lines), x: Math.round(at.x), y: Math.round(at.y), speaker: 'npc', text, choices: [], effects: [] };
	npc.lines.push(l);
	if (from) connect(npc, from.source, from.handle, lineNode(l.id), newChoice);
	return l;
}

/** Stores the drawn position of every node, so that later edits never move the ones laid out automatically. */
export function place(npc: Npc, at: Iterable<[string, Pos]>) {
	for (const [id, p] of at) {
		const x = Math.round(p.x);
		const y = Math.round(p.y);
		if (id === START) npc.start = { x, y };
		const l = npc.lines.find((v) => v.id === lineOf(id));
		if (l) Object.assign(l, { x, y });
	}
}
