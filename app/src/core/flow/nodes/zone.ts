import type { Activator, FieldDef, NodeDef } from '../types.ts';
import { num, str } from '../types.ts';
import { OPS, compare, defineNodes, store } from './common.ts';

const node = defineNodes('zone');
const zone: FieldDef = { key: 'zone', kind: 'zone' };
const noEntities: NodeDef['check'] = (w, map) => map.zones.find((z) => z.id === num(w, 'zone'))?.entities ? undefined : 'zone_no_entities';

const event = (name: string, activator: Activator, rest: Partial<NodeDef> = {}) => node('event', `zone.${name}`, [zone], {
	activator,
	tag: (w) => `zone/${num(w, 'zone')}/${name}`,
	...rest,
});

export const zoneNodes = [
	event('enter', 'player'),
	event('exit', 'player'),
	event('occupied', 'player'),
	event('empty', 'player'),
	event('inside', 'player', { fields: [zone, { key: 'every', kind: 'number', default: 1 }] }),
	event('entity_enter', 'entity', { check: noEntities }),
	event('entity_exit', 'entity', { check: noEntities }),
	node('condition', 'zone.contains', [zone], { needs: 'player', compile: (w, ctx) => [store(ctx, `if entity @s[tag=mc.z.${num(w, 'zone')}]`)] }),
	node('condition', 'zone.count', [zone, { key: 'op', kind: 'select', options: OPS, default: 'ge' }, { key: 'value', kind: 'int', default: 1 }], {
		compile: (w, ctx) => [
			`execute store result score #n MC_Flow if entity @e[tag=mc.ze.${num(w, 'zone')}]`,
			store(ctx, compare(str(w, 'op'), num(w, 'value'), '#n MC_Flow')),
		],
	}),
	node('action', 'zone.set', [zone, { key: 'enabled', kind: 'bool', default: true }], {
		compile: (w) => [`function mapcraft-data:zone/${num(w, 'zone')}/${w.enabled === true ? 'enable' : 'disable'}`],
	}),
];
