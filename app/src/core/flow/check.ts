import type { MapData } from '../mapFile.ts';
import { NODES, activatorOf, type FlowNode } from './registry.ts';
import type { FieldDef, NodeDef, Who } from './types.ts';

export interface Problem { flow: number; node?: number; level: 'error' | 'warning'; code: string; params?: Record<string, string | number> }
interface Ref { kind: string; field: string; value: string | number }

const exists = (f: FieldDef, value: unknown, node: FlowNode, map: MapData): boolean => {
	const w = node.with;
	switch (f.kind) {
		case 'zone': return map.zones.some((z) => z.id === value);
		case 'npc': return (map.npcs ?? []).some((n) => n.id === value);
		case 'cutscene': return map.cutscenes.some((c) => c.id === value);
		case 'cutscene_event': return map.cutscenes.some((c) => c.id === w.cutscene && c.events.some((e) => e.id === value));
		case 'advancement': return map.advancements.some((a) => a.id === value);
		case 'criterion': return value === '' || map.advancements.some((a) => a.id === w.advancement && a.criteria.some((c) => c.name === value));
		case 'flow': return (map.flows ?? []).some((x) => x.id === value);
		case 'flag': return (map.flags ?? []).some((x) => x.name === value);
		case 'sound': return map.sounds.events.some((e) => e.path === value && (!f.options || f.options.includes(e.kind)));
		case 'music': return map.sounds.lists.some((l) => l.id === value) || map.sounds.events.some((e) => e.id === value && e.kind === 'music');
		case 'who': return (value as Who).kind !== 'zone' || map.zones.some((z) => z.id === (value as Who).zone);
		default: return true;
	}
};

export function missingRefs(node: FlowNode, map: MapData): Ref[] {
	const out: Ref[] = [];
	for (const f of NODES[node.type]?.fields ?? []) {
		const value = node.with[f.key];
		if (exists(f, value, node, map)) continue;
		const isWho = f.kind === 'who';
		out.push({ kind: isWho ? 'zone' : f.kind, field: f.key, value: isWho ? (value as Who).zone ?? 0 : value as string | number });
	}
	return out;
}

function needsPlayer(def: NodeDef, node: FlowNode, map: MapData): boolean {
	return def.needs === 'player' || def.fields.some((f) => (
		(f.kind === 'who' && (node.with[f.key] as Who).kind === 'activator')
		|| (f.kind === 'flag' && (map.flags ?? []).some((x) => x.name === node.with[f.key] && x.scope === 'player'))
	));
}

export function problems(map: MapData): Problem[] {
	const out: Problem[] = [];
	for (const flow of map.flows ?? []) {
		const add = (level: Problem['level'], code: string, node?: number, params?: Problem['params']) => {
			out.push({ flow: flow.id, ...(node === undefined ? {} : { node }), level, code, ...(params ? { params } : {}) });
		};
		const event = flow.nodes.find((n) => NODES[n.type].kind === 'event');
		if (!event) add('warning', 'no_event');
		const act = event ? activatorOf(event, map) : 'none';
		const reached = new Set<number>(event ? [event.id] : []);
		for (const id of reached) {
			for (const l of flow.links) if (l.from === id) reached.add(l.to);
		}
		for (const n of flow.nodes) {
			const def = NODES[n.type];
			for (const r of missingRefs(n, map)) add('error', `missing_${r.kind}`, n.id, { field: r.field, value: r.value });
			const code = def.check?.(n.with, map);
			if (code) add('error', code, n.id);
			if (def.kind === 'event') {
				if (n.type.startsWith('zone.entity_') && map.zones.find((z) => z.id === n.with.zone)?.entities?.types.length === 0) {
					add('warning', 'zone_all_entities', n.id, { zone: n.with.zone as number });
				}
				continue;
			}
			if (n.type === 'advancement.has' && map.advancements.find((a) => a.id === n.with.advancement)?.kind === 'detector') {
				add('warning', 'advancement_has_detector', n.id);
			}
			if (event && !reached.has(n.id)) add('warning', 'unreachable', n.id);
			if (event && act !== 'player' && needsPlayer(def, n, map)) add('error', act === 'none' ? 'activator_missing' : 'activator_not_player', n.id);
			const called = n.type === 'flow.call' ? (map.flows ?? []).find((x) => x.id === n.with.flow) : undefined;
			if (flow.enabled && called && !called.enabled) add('warning', 'disabled_called', n.id, { flow: called.id });
		}
	}
	return out;
}
