import type { NodeDef } from '../types.ts';
import { num, str } from '../types.ts';
import { OPS, compare, store } from './common.ts';

const zone = { key: 'zone', kind: 'zone' } as const;
const noEntities: NodeDef['check'] = (w, map) => map.zones.find((z) => z.id === num(w, 'zone'))?.entities ? undefined : 'zone_no_entities';

export const zoneNodes: NodeDef[] = [
	{ type: 'zone.enter', module: 'zone', kind: 'event', activator: 'player', fields: [zone], tag: (w) => `zone/${num(w, 'zone')}/enter` },
	{ type: 'zone.exit', module: 'zone', kind: 'event', activator: 'player', fields: [zone], tag: (w) => `zone/${num(w, 'zone')}/exit` },
	// First player in / last player out (living players: a dead one inside no longer counts)
	{ type: 'zone.occupied', module: 'zone', kind: 'event', activator: 'player', fields: [zone], tag: (w) => `zone/${num(w, 'zone')}/occupied` },
	{ type: 'zone.empty', module: 'zone', kind: 'event', activator: 'player', fields: [zone], tag: (w) => `zone/${num(w, 'zone')}/empty` },
	{ type: 'zone.inside', module: 'zone', kind: 'event', activator: 'player', fields: [zone, { key: 'every', kind: 'number', default: 1 }], tag: (w) => `zone/${num(w, 'zone')}/inside` },
	{ type: 'zone.entity_enter', module: 'zone', kind: 'event', activator: 'entity', fields: [zone], tag: (w) => `zone/${num(w, 'zone')}/entity_enter`, check: noEntities },
	{ type: 'zone.entity_exit', module: 'zone', kind: 'event', activator: 'entity', fields: [zone], tag: (w) => `zone/${num(w, 'zone')}/entity_exit`, check: noEntities },
	{ type: 'zone.contains', module: 'zone', kind: 'condition', needs: 'player', fields: [zone], compile: (w, ctx) => [store(ctx, `if entity @s[tag=mc.z.${num(w, 'zone')}]`)] },
	{
		type: 'zone.count', module: 'zone', kind: 'condition', fields: [zone, { key: 'op', kind: 'select', options: OPS, default: 'ge' }, { key: 'value', kind: 'int', default: 1 }],
		compile: (w, ctx) => [`execute store result score #n MC_Flow if entity @e[tag=mc.ze.${num(w, 'zone')}]`, store(ctx, compare(str(w, 'op'), num(w, 'value'), '#n MC_Flow'))],
	},
	{ type: 'zone.set', module: 'zone', kind: 'action', fields: [zone, { key: 'enabled', kind: 'bool', default: true }], compile: (w) => [`function mapcraft-data:zone/${num(w, 'zone')}/${w.enabled === true ? 'enable' : 'disable'}`] },
];
