import * as v from 'valibot';
import { FLAG_NAME, NODES, nodeSchema, type FlowNode } from './registry.ts';

const id = v.pipe(v.number(), v.integer(), v.minValue(1));
const link = v.strictObject({ from: id, to: id, port: v.optional(v.picklist(['yes', 'no'])) });
type Link = v.InferOutput<typeof link>;

export const flagSchema = v.pipe(v.array(v.strictObject({
	name: v.pipe(v.string(), v.regex(FLAG_NAME, 'A flag name is [a-z0-9_], 1 to 32 characters')),
	scope: v.picklist(['map', 'player']),
	initial: v.optional(v.pipe(v.number(), v.integer()), 0),
})), v.check((value) => new Set(value.map((f) => f.name)).size === value.length, 'Flag names must be unique'));

/** The first structural problem of a flow graph, if any. */
export function graphProblem(nodes: FlowNode[], links: Link[]): string | undefined {
	const byId = new Map(nodes.map((n) => [n.id, n]));
	if (byId.size !== nodes.length) return 'Node ids must be unique in a flow';
	if (nodes.filter((n) => NODES[n.type].kind === 'event').length > 1) return 'A flow has at most one event node';
	for (const l of links) {
		const from = byId.get(l.from), to = byId.get(l.to);
		if (!from || !to) return 'A link names a missing node';
		if (NODES[to.type].kind === 'event') return 'A link must not go into an event node';
		if ((NODES[from.type].kind === 'condition') !== (l.port !== undefined)) return 'A link has a port exactly when it leaves a condition';
	}
	const state = new Map<number, 1 | 2>(); // 1 = on the path, 2 = done
	const cycle = (n: number): boolean => {
		if (state.get(n) === 2) return false;
		if (state.get(n) === 1) return true;
		state.set(n, 1);
		const found = links.some((l) => l.from === n && cycle(l.to));
		state.set(n, 2);
		return found;
	};
	if (nodes.some((n) => cycle(n.id))) return 'A flow must not contain a cycle';
}

export const flowSchema = v.pipe(v.array(v.pipe(v.strictObject({
	id, name: v.pipe(v.string(), v.minLength(1)), enabled: v.optional(v.boolean(), true),
	nodes: v.array(nodeSchema), links: v.array(link),
}), v.rawCheck(({ dataset, addIssue }) => {
	const problem = dataset.typed ? graphProblem(dataset.value.nodes, dataset.value.links) : undefined;
	if (problem) addIssue({ message: problem });
}))), v.check((value) => new Set(value.map((f) => f.id)).size === value.length, 'Flow ids must be unique'));
