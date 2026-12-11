import { NODES } from '@/app/core/flow/registry';
import type { Pos, Who } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import type { FlowNode } from './graph';

export const PREFIX = 'builtin.flow.main';
const named = (list: { id: number; name: string }[], id: number | string | undefined, none: string): string => list.find((x) => x.id === id)?.name ?? `${none} ${id}?`;

/** One line under a node's title: its values, named after the map (zone 3 reads as the zone's name). `t` is the translator. */
export function summary(node: FlowNode, map: MapData, t: (key: string) => string): string {
	const parts: string[] = [];
	for (const f of NODES[node.type].fields) {
		const v = node.with[f.key];
		if (f.key === 'limit') { if (v !== 'each') parts.push(`${t(`${PREFIX}.opt.limit.${String(v)}`)}${v === 'cooldown' ? ` ${String(node.with.cooldown)} s` : ''}`); continue; }
		if (f.key === 'cooldown' || v === undefined) continue;
		switch (f.kind) {
			case 'zone': parts.push(named(map.zones, v as number, t(`${PREFIX}.field.zone`))); break;
			case 'cutscene': parts.push(named(map.cutscenes, v as number, t(`${PREFIX}.field.cutscene`))); break;
			case 'cutscene_event': parts.push(named(map.cutscenes.find((c) => c.id === node.with.cutscene)?.events ?? [], v as number, t(`${PREFIX}.field.event`))); break;
			case 'advancement': parts.push(named(map.advancements, v as number, t(`${PREFIX}.field.advancement`))); break;
			case 'flow': parts.push(named(map.flows ?? [], v as number, t(`${PREFIX}.field.flow`))); break;
			case 'who': {
				const w = v as Who;
				if (w.kind !== 'activator') parts.push(w.kind === 'zone' ? named(map.zones, w.zone, t(`${PREFIX}.field.zone`)) : w.kind === 'selector' ? w.selector ?? '' : t(`${PREFIX}.who.${w.kind}`));
				break;
			}
			case 'select': parts.push(t(`${PREFIX}.opt.${f.key}.${String(v)}`)); break;
			case 'bool': parts.push(`${v ? '✓' : '✗'} ${t(`${PREFIX}.field.${f.key}`)}`); break;
			case 'pos': parts.push(`${(v as Pos).x} ${(v as Pos).y} ${(v as Pos).z}`); break;
			case 'text': case 'command': parts.push(String(v).split('\n')[0]); break;
			default: parts.push(String(v));
		}
	}
	return parts.filter(Boolean).join(' · ');
}
