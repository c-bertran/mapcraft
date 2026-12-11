import * as v from 'valibot';
import type { MapData } from '../mapFile.ts';
import { type Activator, type FieldDef, type NodeDef, type With, type Val, type Pos, type Who } from './types.ts';
import { zoneNodes } from './nodes/zone.ts';
import { cutsceneNodes } from './nodes/cutscene.ts';
import { advancementNodes } from './nodes/advancement.ts';
import { soundNodes } from './nodes/sound.ts';
import { playerNodes } from './nodes/player.ts';
import { flowNodes } from './nodes/flow.ts';
import { mapNodes } from './nodes/map.ts';
import { rawNodes } from './nodes/raw.ts';

/** Every event node also has these: how often the flow may run. */
export const LIMIT: FieldDef[] = [
	{ key: 'limit', kind: 'select', options: ['each', 'once_player', 'once_map', 'cooldown'], default: 'each' },
	{ key: 'cooldown', kind: 'number', default: 0 }, // seconds
];

const defs = [...zoneNodes, ...cutsceneNodes, ...advancementNodes, ...soundNodes, ...playerNodes, ...flowNodes, ...mapNodes, ...rawNodes]
	.map((d): NodeDef => d.kind === 'event' ? { ...d, fields: [...d.fields, ...LIMIT] } : d);
if (new Set(defs.map((d) => d.type)).size !== defs.length) throw new Error('Two flow nodes share a type');
/** Every node of the catalogue, by type: what the editor lists and the compiler runs. */
export const NODES: Record<string, NodeDef> = Object.fromEntries(defs.map((d) => [d.type, d]));

export type FlowNode = { id: number; type: string; x: number; y: number; with: With };

/** What @s is when the flow runs: a flag.changed event follows the scope of its flag. */
export function activatorOf(node: FlowNode, map: MapData): Activator {
	if (node.type === 'flag.changed') return (map.flags ?? []).find((f) => f.name === node.with.flag)?.scope === 'player' ? 'player' : 'none';
	return NODES[node.type]?.activator ?? 'none';
}

const id = v.pipe(v.number(), v.integer(), v.minValue(1));
export const FLAG_NAME = /^[a-z0-9_]{1,32}$/;
const resource = v.pipe(v.string(), v.regex(/^#?([a-z0-9_.-]+:)?[a-z0-9_./-]+$/));
const who = v.pipe(v.strictObject({
	kind: v.picklist(['activator', 'all', 'nearest', 'zone', 'selector']), zone: v.optional(id), selector: v.optional(v.pipe(v.string(), v.minLength(1))),
}), v.check((w) => w.kind !== 'zone' || w.zone !== undefined, 'A zone target needs a zone'), v.check((w) => w.kind !== 'selector' || w.selector !== undefined, 'A selector target needs a selector'));

// The valibot schema of one field, from its kind: the registry is the only place a node is described.
function fieldSchema(f: FieldDef): v.GenericSchema<unknown, Val> {
	switch (f.kind) {
		case 'zone': case 'cutscene': case 'cutscene_event': case 'advancement': case 'flow': case 'music': return id;
		case 'criterion': return v.union([v.literal(''), v.pipe(v.string(), v.regex(FLAG_NAME, 'A criterion name is [a-z0-9_], 1 to 32 characters'))]);
		case 'sound': return v.pipe(v.string(), v.regex(/^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/, 'A sound path is [a-z0-9_.-] segments joined by /'));
		case 'flag': return v.pipe(v.string(), v.regex(FLAG_NAME, 'A flag name is [a-z0-9_], 1 to 32 characters'));
		case 'int': return v.pipe(v.number(), v.integer());
		case 'number': return v.pipe(v.number(), v.minValue(0));
		case 'text': case 'command': return v.string();
		case 'item': case 'entity': case 'effect': return resource;
		case 'gamemode': return v.picklist(['survival', 'creative', 'adventure', 'spectator']);
		case 'select': return v.picklist(f.options ?? []);
		case 'pos': return v.strictObject({ x: v.number(), y: v.number(), z: v.number() }) satisfies v.GenericSchema<unknown, Pos>;
		case 'who': return who satisfies v.GenericSchema<unknown, Who>;
		case 'bool': return v.boolean();
	}
}

const option = (d: NodeDef) => v.strictObject({
	id, type: v.literal(d.type), x: v.number(), y: v.number(),
	with: v.optional(v.strictObject(Object.fromEntries(d.fields.map((f) => [f.key, f.default === undefined ? fieldSchema(f) : v.optional(fieldSchema(f), f.default as never)]))), {}),
});

/** A flow node: `with` is checked per type, strictly. */
export const nodeSchema = v.variant('type', defs.map(option) as unknown as [ReturnType<typeof option>, ...ReturnType<typeof option>[]]) as unknown as v.GenericSchema<unknown, FlowNode>;
