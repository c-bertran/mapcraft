import { NODES } from '@/app/core/flow/registry';
import type { Pos, Who } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import type { FlowNode } from './graph';

export const PREFIX = 'builtin.flow.main';

const named = (list: { id: number; name: string }[], id: number | string | undefined, none: string): string => list.find((x) => x.id === id)?.name ?? `${none} ${id}?`;

export function summary(node: FlowNode, map: MapData, t: (key: string) => string): string {
	const field = (key: string) => t(`${PREFIX}.field.${key}`);
	const parts: string[] = [];
	for (const f of NODES[node.type].fields) {
		const v = node.with[f.key];
		if (f.key === 'limit' && v !== 'each') parts.push(`${t(`${PREFIX}.opt.limit.${String(v)}`)}${v === 'cooldown' ? ` ${String(node.with.cooldown)} s` : ''}`);
		if (f.key === 'limit' || f.key === 'cooldown' || v === undefined) continue;
		switch (f.kind) {
			case 'zone': parts.push(named(map.zones, v as number, field('zone'))); break;
			case 'cutscene': parts.push(named(map.cutscenes, v as number, field('cutscene'))); break;
			case 'cutscene_event': parts.push(named(map.cutscenes.find((c) => c.id === node.with.cutscene)?.events ?? [], v as number, field('event'))); break;
			case 'advancement': parts.push(named(map.advancements, v as number, field('advancement'))); break;
			case 'flow': parts.push(named(map.flows ?? [], v as number, field('flow'))); break;
			case 'who': {
				const w = v as Who;
				if (w.kind === 'zone') parts.push(named(map.zones, w.zone, field('zone')));
				else if (w.kind === 'selector') parts.push(w.selector ?? '');
				else if (w.kind !== 'activator') parts.push(t(`${PREFIX}.who.${w.kind}`));
				break;
			}
			case 'select': parts.push(t(`${PREFIX}.opt.${f.key}.${String(v)}`)); break;
			case 'bool': parts.push(`${v ? '✓' : '✗'} ${field(f.key)}`); break;
			case 'pos': parts.push(`${(v as Pos).x} ${(v as Pos).y} ${(v as Pos).z}`); break;
			case 'text': case 'command': parts.push(String(v).split('\n')[0]); break;
			default: parts.push(String(v));
		}
	}
	return parts.filter(Boolean).join(' · ');
}
