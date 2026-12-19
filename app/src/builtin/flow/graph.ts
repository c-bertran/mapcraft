import type { Edge, Node } from '@vue-flow/core';
import { NODES, activatorOf, type FlowNode } from '@/app/core/flow/registry';
import type { Activator, FieldDef, NodeDef, Val, With } from '@/app/core/flow/types';
import { generate } from '@/app/core/gen/flow';
import type { MapData } from '@/app/core/mapFile';

export type Flow = NonNullable<MapData['flows']>[number];
export type Link = Flow['links'][number];
export type { FlowNode };

export const OUT = 'out';
export const IN = 'in';
export const SEQUENCE = 'control.sequence';
export const portsOf = (node: FlowNode): string[] => {
	if (node.type === SEQUENCE) return Array.from({ length: Number(node.with.outputs) }, (_, i) => String(i + 1));
	return NODES[node.type].kind === 'condition' ? ['yes', 'no'] : [OUT];
};
const kindOf = (node: FlowNode) => NODES[node.type].kind;
export const eventOf = (flow: Flow): FlowNode | undefined => flow.nodes.find((n) => kindOf(n) === 'event');
const nextId = (ids: number[]): number => Math.max(0, ...ids) + 1;

export const activatorOfFlow = (flow: Flow, map: MapData): Activator | undefined => {
	const e = eventOf(flow);
	return e && activatorOf(e, map);
};

// Removing outputs removes the links that leave them
export function setSequenceOutputs(flow: Flow, id: number, outputs: number): void {
	const node = flow.nodes.find((n) => n.id === id);
	if (!node) return;
	node.with.outputs = outputs;
	flow.links = flow.links.filter((l) => l.from !== id || Number(l.port) <= outputs);
}

const handle = (l: Link) => l.port ?? OUT;
const portOf = (h?: string | null) => h && h !== OUT ? { port: h } : {};

export function toGraph(flow: Flow): { nodes: Node<{ id: number }>[]; edges: Edge[] } {
	return {
		nodes: flow.nodes.map((n) => ({ id: String(n.id), type: 'flow', position: { x: n.x, y: n.y }, data: { id: n.id } })),
		edges: flow.links.map((l) => ({
			id: `${l.from}-${handle(l)}-${l.to}`,
			source: String(l.from),
			target: String(l.to),
			sourceHandle: handle(l),
			targetHandle: IN,
			class: l.port ?? '',
		})),
	};
}

export function fromGraph(flow: Flow, nodes: Pick<Node, 'id' | 'position'>[], edges: Pick<Edge, 'source' | 'target' | 'sourceHandle'>[]): Pick<Flow, 'nodes' | 'links'> {
	const at = new Map(nodes.map((n) => [n.id, n.position]));
	return {
		nodes: flow.nodes.map((n) => {
			const p = at.get(String(n.id));
			return p ? { ...n, x: Math.round(p.x), y: Math.round(p.y) } : n;
		}),
		links: edges.map((e): Link => ({ from: Number(e.source), to: Number(e.target), ...portOf(e.sourceHandle) })),
	};
}

type LinkProblem = 'into_event' | 'cycle' | 'port' | 'duplicate' | 'missing';

export function linkProblem(flow: Flow, link: Link): LinkProblem | undefined {
	const from = flow.nodes.find((n) => n.id === link.from);
	const to = flow.nodes.find((n) => n.id === link.to);
	if (!from || !to) return 'missing';
	if (kindOf(to) === 'event') return 'into_event';
	if (!portsOf(from).includes(link.port ?? OUT)) return 'port';
	if (flow.links.some((l) => l.from === link.from && l.to === link.to && l.port === link.port)) return 'duplicate';
	const seen = new Set<number>();
	const todo = [link.to];
	for (let n = todo.pop(); n !== undefined; n = todo.pop()) {
		if (n === link.from) return 'cycle';
		if (seen.has(n)) continue;
		seen.add(n);
		todo.push(...flow.links.filter((l) => l.from === n).map((l) => l.to));
	}
}

type Defaults = { with: With } | { missing: string };

// `w`: the fields before this one; undefined when the map has nothing to offer (a zone field in a map without zones)
function firstOf(f: FieldDef, def: NodeDef, w: With, map: MapData, flow: Flow, act: Activator | undefined): Val | undefined {
	const flags = map.flags ?? [];
	switch (f.kind) {
		case 'zone': return map.zones[0]?.id;
		case 'npc': return map.npcs?.[0]?.id;
		case 'cutscene': return (def.fields.some((x) => x.kind === 'cutscene_event') ? map.cutscenes.find((c) => c.events.length) : map.cutscenes[0])?.id;
		case 'cutscene_event': return map.cutscenes.find((c) => c.id === w.cutscene)?.events[0]?.id;
		case 'advancement': return map.advancements[0]?.id;
		case 'flow': return map.flows?.find((x) => x.id !== flow.id)?.id;
		case 'music': return map.sounds.lists[0]?.id ?? map.sounds.events.find((e) => e.kind === 'music')?.id;
		case 'sound': return map.sounds.events.find((e) => !f.options || f.options.includes(e.kind))?.path;
		// an action cannot use a player flag in a flow without a player
		case 'flag': return (flags.find((x) => act === 'player' || x.scope === 'map') ?? flags[0])?.name;
		case 'select': return f.options?.[0];
		default: return DEFAULTS[f.kind];
	}
}

const DEFAULTS: Partial<Record<FieldDef['kind'], Val>> = {
	criterion: '',
	item: 'minecraft:stone',
	entity: 'minecraft:zombie',
	effect: 'minecraft:speed',
	int: 0,
	number: 0,
	text: '',
	command: '',
	bool: false,
	pos: { x: 0, y: 64, z: 0 },
	gamemode: 'survival',
	who: { kind: 'activator' },
};

function defaultsFor(def: NodeDef, map: MapData, flow: Flow, over: With = {}): Defaults {
	const act = activatorOfFlow(flow, map);
	const w: With = {};
	for (const f of def.fields) {
		let v = over[f.key] ?? (f.default === undefined ? firstOf(f, def, w, map, flow, act) : f.default);
		if (f.kind === 'who' && act !== undefined && act !== 'player') v = { kind: 'all' };
		if (v === undefined) return { missing: f.kind };
		w[f.key] = typeof v === 'object' ? { ...v } : v;
	}
	return { with: w };
}

export interface MenuItem { type: string; def: NodeDef; disabled?: string }

export function menuItems(flow: Flow, map: MapData, events: boolean): MenuItem[] {
	const act = activatorOfFlow(flow, map);
	return Object.values(NODES).filter((d) => events || d.kind !== 'event').map((def) => {
		const miss = defaultsFor(def, map, flow);
		let disabled: string | undefined;
		if (def.kind === 'event' && act !== undefined) disabled = 'one_event';
		else if (def.needs === 'player' && act !== undefined && act !== 'player') disabled = act === 'none' ? 'activator_missing' : 'activator_not_player';
		else if ('missing' in miss) disabled = `lack_${miss.missing}`;
		return { type: def.type, def, ...(disabled ? { disabled } : {}) };
	});
}

export function newNode(flow: Flow, map: MapData, type: string, x: number, y: number, over: With = {}): FlowNode | undefined {
	const d = defaultsFor(NODES[type], map, flow, over);
	return 'with' in d ? { id: nextId(flow.nodes.map((n) => n.id)), type, x: Math.round(x), y: Math.round(y), with: d.with } : undefined;
}

export function newFlow(map: MapData, name: string, type?: string, zone?: number): Flow {
	const flow: Flow = { id: nextId((map.flows ?? []).map((f) => f.id)), name, enabled: true, nodes: [], links: [] };
	const event = type && NODES[type]?.kind === 'event' ? newNode(flow, map, type, 40, 120, zone === undefined ? {} : { zone }) : undefined;
	if (event) flow.nodes.push(event);
	return flow;
}

const SHIFT: Record<string, number> = { yes: -40, no: 80 };
export const placeAfter = (from: FlowNode, port: string): { x: number; y: number } => ({ x: from.x + 260, y: from.y + (SHIFT[port] ?? ((Number(port) - 1) * 70 || 0)) });

interface Preview { path: string; text: string }

const PACK = 'data/mapcraft-data/';

// The files of a flow (relative to function/flow/<id>/), or of one node: its function and the ones it needs; an event: its entry and its tag
export function previewOf(map: MapData, flowId: number, nodeId?: number): Preview[] {
	let files: Record<string, string>;
	try {
		files = generate(map).datapack;
	} catch {
		return [];
	}
	const dir = `${PACK}function/flow/${flowId}/`;
	const own = Object.keys(files).filter((p) => p.startsWith(dir)).map((p) => p.slice(dir.length)).sort();
	if (nodeId === undefined) return own.map((path) => ({ path, text: files[dir + path] }));
	const node = map.flows?.find((f) => f.id === flowId)?.nodes.find((n) => n.id === nodeId);
	if (!node) return [];
	const names = kindOf(node) === 'event' ? ['entry.mcfunction'] : own.filter((p) => p === `n${nodeId}.mcfunction` || p.startsWith(`n${nodeId}_`));
	const out = names.map((path) => ({ path, text: files[dir + path] ?? '' }));
	const tag = NODES[node.type].tag?.(node.with);
	const tagText = tag === undefined ? undefined : files[`${PACK}tags/function/on/${tag}.json`];
	return tagText ? [...out, { path: `tags/on/${tag}.json`, text: tagText }] : out;
}
