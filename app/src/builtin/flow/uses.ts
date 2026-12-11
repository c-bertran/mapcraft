import { NODES } from '@/app/core/flow/registry';
import type { Who } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import type { Flow, FlowNode } from './graph';

/** The events of a zone, in the order the zone inspector lists them. */
export const ZONE_EVENTS = ['zone.enter', 'zone.exit', 'zone.occupied', 'zone.empty', 'zone.inside', 'zone.entity_enter', 'zone.entity_exit'] as const;

export interface Use { flow: Flow; node: FlowNode }
const each = (map: MapData): Use[] => (map.flows ?? []).flatMap((flow) => flow.nodes.map((node) => ({ flow, node })));

/** The flows whose event node (of that type) is on this zone. */
export const zoneEvents = (map: MapData, zone: number, type: string): Use[] => each(map).filter((u) => u.node.type === type && u.node.with.zone === zone);

/** The nodes, events apart, that name this zone: a zone field or a target "players in the zone". */
export const zoneUsers = (map: MapData, zone: number): Use[] => each(map).filter(({ node }) => NODES[node.type].kind !== 'event'
	&& NODES[node.type].fields.some((f) => (f.kind === 'zone' && node.with[f.key] === zone) || (f.kind === 'who' && (node.with[f.key] as Who).kind === 'zone' && (node.with[f.key] as Who).zone === zone)));

/** The flows whose event node is "advancement done" on this advancement. */
export const advancementEvents = (map: MapData, advancement: number): Use[] => each(map).filter((u) => u.node.type === 'advancement.done' && u.node.with.advancement === advancement);

/** The nodes, events apart, that name this advancement. */
export const advancementUsers = (map: MapData, advancement: number): Use[] => each(map).filter(({ node }) => NODES[node.type].kind !== 'event'
	&& NODES[node.type].fields.some((f) => f.kind === 'advancement' && node.with[f.key] === advancement));
