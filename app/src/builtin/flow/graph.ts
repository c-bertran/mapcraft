import type { Edge, Node } from '@vue-flow/core';
import { NODES, activatorOf, type FlowNode } from '@/app/core/flow/registry';
import type { Activator, FieldDef, NodeDef, Val, With } from '@/app/core/flow/types';
import { generate } from '@/app/core/gen/flow';
import type { MapData } from '@/app/core/mapFile';

export type Flow = NonNullable<MapData['flows']>[number];
export type Link = Flow['links'][number];
export type { FlowNode };

/** Handle ids: a condition has `yes` and `no`, every other node `out`; every node but an event takes `in`. */
export const OUT = 'out';
export const IN = 'in';
export const portsOf = (type: string): string[] => NODES[type].kind === 'condition' ? ['yes', 'no'] : [OUT];
export const kindOf = (node: FlowNode) => NODES[node.type].kind;
export const eventOf = (flow: Flow): FlowNode | undefined => flow.nodes.find((n) => kindOf(n) === 'event');
export const nextId = (ids: number[]): number => Math.max(0, ...ids) + 1;
export const activatorOfFlow = (flow: Flow, map: MapData): Activator | undefined => { const e = eventOf(flow); return e && activatorOf(e, map); };

/** The flow as Vue Flow wants it. The yaml stays the source of truth: a node carries its id, the rest is read from the map. */
export function toGraph(flow: Flow): { nodes: Node<{ id: number }>[]; edges: Edge[] } {
	return {
		nodes: flow.nodes.map((n) => ({ id: String(n.id), type: 'flow', position: { x: n.x, y: n.y }, data: { id: n.id } })),
		edges: flow.links.map((l) => ({
			id: `${l.from}-${l.port ?? OUT}-${l.to}`, source: String(l.from), target: String(l.to), sourceHandle: l.port ?? OUT, targetHandle: IN, class: l.port ?? '',
		})),
	};
}

/** Back to yaml: positions from the nodes (the rest of the node is kept), links from the edges. */
export function fromGraph(flow: Flow, nodes: Pick<Node, 'id' | 'position'>[], edges: Pick<Edge, 'source' | 'target' | 'sourceHandle'>[]): Pick<Flow, 'nodes' | 'links'> {
	const at = new Map(nodes.map((n) => [n.id, n.position]));
	return {
		nodes: flow.nodes.map((n) => { const p = at.get(String(n.id)); return p ? { ...n, x: Math.round(p.x), y: Math.round(p.y) } : n; }),
		links: edges.map((e): Link => ({ from: Number(e.source), to: Number(e.target), ...(e.sourceHandle && e.sourceHandle !== OUT ? { port: e.sourceHandle as 'yes' | 'no' } : {}) })),
	};
}

export type LinkProblem = 'into_event' | 'cycle' | 'port' | 'duplicate' | 'missing';
/** Why a link cannot be added (the code is translated by the UI). */
export function linkProblem(flow: Flow, link: Link): LinkProblem | undefined {
	const from = flow.nodes.find((n) => n.id === link.from), to = flow.nodes.find((n) => n.id === link.to);
	if (!from || !to) return 'missing';
	if (kindOf(to) === 'event') return 'into_event';
	if ((kindOf(from) === 'condition') !== (link.port !== undefined)) return 'port';
	if (flow.links.some((l) => l.from === link.from && l.to === link.to && l.port === link.port)) return 'duplicate';
	const seen = new Set<number>(), todo = [link.to];
	for (let n = todo.pop(); n !== undefined; n = todo.pop()) {
		if (n === link.from) return 'cycle';
		if (seen.has(n)) continue;
		seen.add(n);
		todo.push(...flow.links.filter((l) => l.from === n).map((l) => l.to));
	}
}

type Defaults = { with: With } | { missing: string };
const same = (v: Val): Val => typeof v === 'object' ? { ...v } : v;

/** The first value of a field in the map, or undefined when the map has none (a zone field in a map without zones). `w`: the fields before it. */
function firstOf(f: FieldDef, def: NodeDef, w: With, map: MapData, flow: Flow, act: Activator | undefined): Val | undefined {
	switch (f.kind) {
		case 'zone': return map.zones[0]?.id;
		// a node that also picks an event of the cutscene starts on a cutscene that has one
		case 'cutscene': return (def.fields.some((x) => x.kind === 'cutscene_event') ? map.cutscenes.find((c) => c.events.length) : map.cutscenes[0])?.id;
		case 'cutscene_event': return map.cutscenes.find((c) => c.id === w.cutscene)?.events[0]?.id;
		case 'advancement': return map.advancements[0]?.id;
		case 'criterion': return '';
		case 'flow': return map.flows?.find((x) => x.id !== flow.id)?.id;
		case 'music': return map.sounds.lists[0]?.id ?? map.sounds.events.find((e) => e.kind === 'music')?.id;
		case 'sound': return map.sounds.events.find((e) => !f.options || f.options.includes(e.kind))?.path;
		// without a player in the flow, a player flag could not be used by an action
		case 'flag': return ((map.flags ?? []).find((x) => act === 'player' || x.scope === 'map') ?? (map.flags ?? [])[0])?.name;
		case 'item': return 'minecraft:stone';
		case 'entity': return 'minecraft:zombie';
		case 'effect': return 'minecraft:speed';
		case 'int': case 'number': return 0;
		case 'text': case 'command': return '';
		case 'bool': return false;
		case 'select': return f.options?.[0];
		case 'pos': return { x: 0, y: 64, z: 0 };
		case 'gamemode': return 'survival';
		case 'who': return { kind: 'activator' };
	}
}

/** The `with` of a new node: the field defaults, then a first value from the map; `missing` names the field kind the map cannot give. */
export function defaultsFor(def: NodeDef, map: MapData, flow: Flow, over: With = {}): Defaults {
	const act = activatorOfFlow(flow, map);
	const w: With = {};
	for (const f of def.fields) {
		let v = over[f.key] ?? (f.default === undefined ? firstOf(f, def, w, map, flow, act) : f.default);
		// "the triggering player" of a flow without one would be an error: everyone instead
		if (f.kind === 'who' && act !== undefined && act !== 'player') v = { kind: 'all' };
		if (v === undefined) return { missing: f.kind };
		w[f.key] = same(v);
	}
	return { with: w };
}

export interface MenuItem { type: string; def: NodeDef; disabled?: string }
/** Every node that can be added, with the reason (a problem code) when it cannot: events only from the palette, one per flow. */
export function menuItems(flow: Flow, map: MapData, events: boolean): MenuItem[] {
	const act = activatorOfFlow(flow, map);
	return Object.values(NODES).filter((d) => events || d.kind !== 'event').map((def) => {
		const miss = defaultsFor(def, map, flow);
		const disabled = def.kind === 'event' && act !== undefined ? 'one_event'
			: def.needs === 'player' && act !== undefined && act !== 'player' ? (act === 'none' ? 'activator_missing' : 'activator_not_player')
				: 'missing' in miss ? `lack_${miss.missing}` : undefined;
		return { type: def.type, def, ...(disabled ? { disabled } : {}) };
	});
}

/** A node of that type, ready to be pushed into the flow; undefined when the map cannot fill it. */
export function newNode(flow: Flow, map: MapData, type: string, x: number, y: number, over: With = {}): FlowNode | undefined {
	const d = defaultsFor(NODES[type], map, flow, over);
	return 'with' in d ? { id: nextId(flow.nodes.map((n) => n.id)), type, x: Math.round(x), y: Math.round(y), with: d.with } : undefined;
}

/** A flow made of one event node, on a zone (the zone inspector's "new flow on this event"). */
export function newFlow(map: MapData, name: string, type?: string, zone?: number): Flow {
	const flow: Flow = { id: nextId((map.flows ?? []).map((f) => f.id)), name, enabled: true, nodes: [], links: [] };
	const event = type && NODES[type]?.kind === 'event' ? newNode(flow, map, type, 40, 120, zone === undefined ? {} : { zone }) : undefined;
	if (event) flow.nodes.push(event);
	return flow;
}

/** Where a node added after `from` lands: right of it, a conditions's yes above and no below. */
export const placeAfter = (from: FlowNode, port: string): { x: number; y: number } => ({ x: from.x + 260, y: from.y + (port === 'no' ? 80 : port === 'yes' ? -40 : 0) });

export interface Preview { path: string; text: string }
/** The generated files of a flow (relative to function/flow/<id>/), or of one node: its function and the ones it needs (wait: resume, go); an event: its entry and its tag. */
export function previewOf(map: MapData, flowId: number, nodeId?: number): Preview[] {
	let files: Record<string, string>;
	try { files = generate(map).datapack; } catch { return []; }
	const dir = `data/mapcraft-data/function/flow/${flowId}/`;
	const own = Object.keys(files).filter((p) => p.startsWith(dir)).map((p) => p.slice(dir.length)).sort();
	if (nodeId === undefined) return own.map((path) => ({ path, text: files[dir + path] }));
	const node = map.flows?.find((f) => f.id === flowId)?.nodes.find((n) => n.id === nodeId);
	if (!node) return [];
	const out = kindOf(node) === 'event' ? ['entry.mcfunction'] : own.filter((p) => p === `n${nodeId}.mcfunction` || p.startsWith(`n${nodeId}_`));
	const tag = NODES[node.type].tag?.(node.with);
	return [...out.map((path) => ({ path, text: files[dir + path] ?? '' })), ...(tag === undefined || !files[`data/mapcraft-data/tags/function/on/${tag}.json`] ? [] : [{ path: `tags/on/${tag}.json`, text: files[`data/mapcraft-data/tags/function/on/${tag}.json`] }])];
}
