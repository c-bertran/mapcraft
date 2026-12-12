import { NODES } from '@/app/core/flow/registry';
import type { Who } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import type { Flow, FlowNode } from './graph';

export const ZONE_EVENTS = ['zone.enter', 'zone.exit', 'zone.occupied', 'zone.empty', 'zone.inside', 'zone.entity_enter', 'zone.entity_exit'] as const;

export interface Use { flow: Flow; node: FlowNode }

const each = (map: MapData): Use[] => (map.flows ?? []).flatMap((flow) => flow.nodes.map((node) => ({ flow, node })));

export const zoneEvents = (map: MapData, zone: number, type: string): Use[] => each(map).filter((u) => u.node.type === type && u.node.with.zone === zone);

export const zoneUsers = (map: MapData, zone: number): Use[] => each(map).filter(({ node }) => {
	const def = NODES[node.type];
	return def.kind !== 'event' && def.fields.some((f) => {
		const v = node.with[f.key];
		return (f.kind === 'zone' && v === zone) || (f.kind === 'who' && (v as Who).kind === 'zone' && (v as Who).zone === zone);
	});
});
