import { activeRegistries } from '@/app/core/versions';
import { locationOf, setLocation, setTool, toolOf } from './blockUse';
import { FLAGS, extraOf, withExtra, PRE } from './entity';
import { setKey } from './shape';

export interface Row {
	key: string;
	w: string;
	p?: Record<string, unknown>;
	l?: string;
	on?: boolean;
	get?: (v: any) => unknown;
	set?: (v: any, x: any) => unknown;
}
export interface Spec { prefix: string, open: Row[], opt: Row[], pre?: string }

export const SLOTS = ['head', 'chest', 'legs', 'feet', 'mainhand', 'offhand', 'body', 'saddle'];

const ofRegistry = (kind: 'entity_type' | 'mob_effect') => () => activeRegistries()[kind] as string[];
const r = (w: string, key: string, p?: Row['p'], extra: Partial<Row> = {}): Row => ({ key, w, p, ...extra });
const flag = (key: string, p?: Row['p']): Row => r('yesno', key, p, { on: true });
const spec = (prefix: string, open: Row[], opt: Row[] = [], pre?: string): Spec => ({ prefix, open, opt, pre });

const COUNT = { integer: true, min: 0 };
const DIMENSIONS = ['overworld', 'the_nether', 'the_end'].map((d) => `minecraft:${d}`);

// Vanilla potions: no registry for them in core/data.
const base = ['night_vision', 'invisibility', 'leaping', 'fire_resistance', 'swiftness', 'slowness', 'turtle_master', 'water_breathing', 'poison', 'regeneration', 'strength', 'weakness', 'slow_falling'];
const POTIONS = [
	...'water mundane thick awkward healing strong_healing harming strong_harming luck wind_charged weaving oozing infested'.split(' '),
	...base,
	...base.map((p) => `long_${p}`),
	...'leaping swiftness slowness turtle_master poison regeneration strength'.split(' ').map((p) => `strong_${p}`)
].map((p) => `minecraft:${p}`);

export const SPECS: Record<string, Spec> = {
	item: spec('item', [r('ids', 'items', { kind: 'item' }), r('range', 'count', COUNT)], [r('json', 'components'), r('json', 'predicates')]),
	block: spec('block', [r('ids', 'blocks', { kind: 'block' }), r('state', 'state')], [r('text', 'nbt', { mono: true })]),
	fluid: spec('fluid', [r('ids', 'fluids'), r('state', 'state')]),
	distance: spec('distance', ['x', 'y', 'z', 'horizontal', 'absolute'].map((k) => r('range', k))),
	position: spec('distance', ['x', 'y', 'z'].map((k) => r('range', k))),
	slots: spec('slots', ['occupied', 'full', 'empty'].map((k) => r('range', k, COUNT))),
	equipment: spec('equipment', [], SLOTS.map((k) => r('item', k))),
	effect: spec('effects', [
		r('ids', 'id', { single: true, options: ofRegistry('mob_effect') }, { l: 'effect' }),
		r('range', 'amplifier', { integer: true }),
		r('range', 'duration', COUNT),
		r('yesno', 'ambient'),
		r('yesno', 'visible')
	]),
	tag: spec('damageType', [r('ids', 'id', undefined, { l: 'tag' }), r('switch', 'expected')]),
	damage: spec('damage', [r('range', 'dealt'), r('range', 'taken')], [flag('blocked'), r('entity', 'source_entity'), r('damageType', 'type')]),
	damageType: spec('damageType', [r('rows', 'tags', { conv: 'tags' }, { l: '' })], [r('entity', 'source_entity'), r('entity', 'direct_entity'), flag('is_direct')]),
	blockUse: spec('blockUse', [
		r('location', 'location', undefined, { get: locationOf, set: setLocation }),
		r('item', 'tool', undefined, { get: toolOf, set: setTool })
	]),
	location: spec('location', [
		r('block', 'block'),
		r('ids', 'biomes'),
		r('ids', 'structures'),
		r('ids', 'dimension', { single: true, options: DIMENSIONS })
	], [
		r('position', 'position'),
		r('fluid', 'fluid'),
		r('range', 'light', { integer: true, min: 0, max: 15 }, {
			get: (v) => v?.light?.light,
			set: (v, x) => setKey(v, 'light', setKey(v?.light, 'light', x))
		}),
		flag('smokey', { two: true }),
		flag('can_see_sky', { two: true })
	]),
	flags: spec('entityFlags', [], FLAGS.map((k) => flag(k))),
	entity: spec('entity', [
		r('ids', 'entity_type', { options: ofRegistry('entity_type') }),
		r('text', 'nbt', { mono: true, trim: true }),
		r('flags', 'flags')
	], [
		r('location', 'location'),
		r('location', 'stepping_on'),
		r('distance', 'distance'),
		r('rows', 'effects', { conv: 'effects' }),
		r('equipment', 'equipment'),
		r('entity', 'vehicle'),
		r('entity', 'passenger'),
		r('entity', 'targeted_entity'),
		r('text', 'team', { trim: true }),
		r('json', 'components'),
		r('json', 'predicates'),
		r('json', 'other', undefined, { get: extraOf, set: withExtra })
	], PRE)
};

const ids = (dl: string, p?: Row['p']) => ({ w: 'ids', p, dl });
const range = (p?: Row['p']) => ({ w: 'range', p });

export const COND: Record<string, { w: string, p?: Row['p'], dl?: string }> = {
	entity: { w: 'entity' },
	block_use: { w: 'blockUse' },
	location: { w: 'location' },
	blocks: ids('block.blocks', { kind: 'block' }),
	state: { w: 'state' },
	int: range({ integer: true, exact: true }),
	int_range: range({ integer: true }),
	range: range(),
	item: { w: 'item' },
	potion: ids('potion.potion', { single: true, options: POTIONS }),
	dimension: ids('dimension.dimension', { single: true, options: DIMENSIONS }),
	effects: { w: 'rows', p: { conv: 'effects' } },
	damage: { w: 'damage' },
	damage_type: { w: 'damageType' },
	distance: { w: 'distance' },
	slots: { w: 'slots' },
	recipes: ids('ids.recipes'),
	loot_tables: ids('ids.loot_tables')
};
