import { describe, expect, it } from 'vitest';
import { generate, problems } from './advancement';
import type { Advancement, MapData } from '../mapFile';
import { fromVanilla } from '../../builtin/advancement/ops';

const display = { icon: 'minecraft:stone', title: 'T', description: 'D', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false } as const;
const prog = (id: number, parent: number | undefined, extra: Partial<Extract<Advancement, { kind: 'progress' }>> = {}): Advancement => ({
	id, kind: 'progress', name: `n${id}`, parent, display, criteria: [{ name: 'c', trigger: 'tick' }], requirements: 'all', ...extra,
});
const base = (advancements: Advancement[]): MapData => ({
	version: 2, zones: [], cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [], advancements,
});
const read = (m: MapData, path: string) => generate(m).datapack[path];
const json = (m: MapData, id: number) => JSON.parse(read(m, `data/mapcraft-data/advancement/${id}.json`));
const done = (m: MapData, id: number) => read(m, `data/mapcraft-data/function/advancement/${id}/done.mcfunction`);

const tab: Advancement[] = [
	prog(1, undefined, { display: { ...display, background: 'minecraft:textures/gui/advancements/backgrounds/stone.png', title: { text: 'Root', color: 'gold', bold: true, italic: false } }, rewards: { experience: 5 } }),
	prog(2, 1, { criteria: [{ name: 'table', trigger: 'inventory_changed', conditions: { items: [{ items: 'minecraft:crafting_table' }] } }] }),
	prog(3, 1, { criteria: [{ name: 'kill', trigger: 'player_killed_entity', conditions: { entity: { 'minecraft:entity_type': 'minecraft:creeper' } } }], rewards: { loot: ['minecraft:chests/simple_dungeon'] } }),
	{ id: 9, kind: 'detector', name: 'Eat', criteria: [{ name: 'eat', trigger: 'consume_item', conditions: { item: { items: 'minecraft:golden_apple' } } }], requirements: 'all' },
];

describe('advancement generator', () => {
	it('matches snapshot', () => expect(generate(base(tab)).datapack).toMatchSnapshot());
	it('rewrites the background, styles titles and wraps entities', () => {
		const m = base(tab);
		expect(json(m, 1).display).toMatchObject({ background: 'minecraft:gui/advancements/backgrounds/stone', title: { text: 'Root', color: 'gold', bold: true } });
		expect(json(m, 1).display.title.italic).toBeUndefined();
		expect(json(m, 3).parent).toBe('mapcraft-data:1');
		expect(json(m, 3).criteria.kill.conditions.entity).toEqual({ type: 'minecraft:entity_properties', entity: 'this', predicate: { 'minecraft:entity_type': 'minecraft:creeper' } });
	});
	it('always writes title and description, even empty (the game requires both)', () => {
		const m = base([prog(1, undefined, { display: { ...display, title: '', description: '' } }), prog(2, 1, { display: { ...display, title: { text: '', bold: true }, description: '' } })]);
		expect(json(m, 1).display).toMatchObject({ title: '', description: '' });
		expect(json(m, 2).display).toMatchObject({ title: { text: '', bold: true }, description: '' });
		expect(json(m, 1).display.background).toBe('minecraft:gui/advancements/backgrounds/stone'); // a root needs one
		expect(json(m, 2).display.background).toBeUndefined();
	});
	it('wraps fall_after_explosion.cause', () => {
		const m = base([prog(1, undefined, { criteria: [{ name: 'c', trigger: 'fall_after_explosion', conditions: { cause: { 'minecraft:entity_type': 'minecraft:creeper' } } }] })]);
		expect(json(m, 1).criteria.c.conditions.cause.type).toBe('minecraft:entity_properties');
	});
	it('keeps ids across rename and reparent', () => {
		const moved = base(tab.map((a) => a.id === 3 ? { ...a, name: 'renamed', parent: 2 } as Advancement : a));
		expect(Object.keys(generate(moved).datapack)).toEqual(Object.keys(generate(base(tab)).datapack));
		expect(json(moved, 3).parent).toBe('mapcraft-data:2');
	});
	it('revokes only detectors, and calls the user function last', () => {
		const m = base([...tab.slice(0, 2), prog(5, 1, { rewards: { function: 'my:fn' } }), tab[3]]);
		expect(done(m, 9).split('\n')[0]).toBe('advancement revoke @s only mapcraft-data:9');
		expect(done(m, 2)).not.toContain('revoke');
		expect(done(m, 2)).toContain('execute at @s run function #mapcraft-data:on/advancement/2/done');
		expect(done(m, 5).trim().split('\n').pop()).toBe('function my:fn');
		expect(json(m, 5).rewards.function).toBe('mapcraft-data:advancement/5/done');
	});
	it('writes requirements all, any and custom', () => {
		const criteria = [{ name: 'a', trigger: 'tick' }, { name: 'b', trigger: 'tick' }, { name: 'c', trigger: 'tick' }];
		expect(json(base([prog(1, undefined, { criteria })]), 1).requirements).toEqual([['a'], ['b'], ['c']]);
		expect(json(base([prog(1, undefined, { criteria, requirements: 'any' })]), 1).requirements).toEqual([['a', 'b', 'c']]);
		const custom = base([prog(1, undefined, { criteria, requirements: [['a', 'b']] })]);
		expect(json(custom, 1).requirements).toEqual([['a', 'b']]);
		expect(problems(custom)).toEqual([{ id: 1, level: 'warning', code: 'unused_criterion', params: { criterion: 'c' } }]);
	});
	it('keeps unknown condition keys with a warning', () => {
		const m = base([prog(1, undefined, { criteria: [{ name: 'c', trigger: 'consume_item', conditions: { foo: 1 } }] })]);
		expect(json(m, 1).criteria.c.conditions).toEqual({ foo: 1 });
		expect(problems(m)).toEqual([{ id: 1, level: 'warning', code: 'unknown_condition', params: { criterion: 'c', key: 'foo' } }]);
	});
	it('skips an unknown trigger and its descendants', () => {
		const m = base([prog(1, undefined), prog(2, 1, { criteria: [{ name: 'c', trigger: 'nope' }] }), prog(3, 2), prog(4, 1)]);
		expect(problems(m).map((p) => [p.id, p.code])).toEqual([[2, 'unknown_trigger'], [3, 'orphan']]);
		expect(Object.keys(generate(m).datapack).filter((k) => k.includes('/advancement/') && k.endsWith('.json'))).toEqual(['data/mapcraft-data/advancement/1.json', 'data/mapcraft-data/advancement/4.json']);
	});
});

describe('vanilla override', () => {
	const vanilla = {
		parent: 'minecraft:story/root',
		criteria: { 'minecraft:get_stone': { trigger: 'minecraft:inventory_changed', conditions: { items: [{ items: '#minecraft:stone_tool_materials' }] } } },
		display: { icon: { id: 'minecraft:wooden_pickaxe', count: 2 }, title: { translate: 'advancements.story.mine_stone.title' }, description: { translate: 'nope' }, frame: 'goal' },
		requirements: [['minecraft:get_stone']],
		sends_telemetry_event: true
	};
	const lang = { 'advancements.story.mine_stone.title': 'Stone Age' };
	const over = (list: Advancement[] = []) => fromVanilla(list, 'minecraft:story/mine_stone', vanilla, lang);
	const PATH = 'data/minecraft/advancement/story/mine_stone.json';

	it('imports the editable fields and keeps the rest in extra', () => {
		const a = over([prog(4, undefined)]);
		expect(a).toMatchObject({
			id: 5, name: 'story/mine_stone', requirements: [['get_stone']],
			display: { icon: 'minecraft:wooden_pickaxe', title: 'Stone Age', description: 'nope', frame: 'goal', show_toast: true, announce_to_chat: true },
			criteria: [{ name: 'get_stone', trigger: 'inventory_changed' }],
			override: { id: 'minecraft:story/mine_stone', parent: 'minecraft:story/root', extra: { sends_telemetry_event: true, display: { icon: { count: 2 } } } }
		});
		expect(a.display.background).toBeUndefined();
	});
	it('writes the vanilla path with the vanilla parent, the extra fields and our hook', () => {
		const m = base([over(), prog(2, 1)]);
		const out = JSON.parse(read(m, PATH));
		expect(out).toMatchObject({ parent: 'minecraft:story/root', sends_telemetry_event: true, display: { icon: { id: 'minecraft:wooden_pickaxe', count: 2 }, title: 'Stone Age' } });
		expect(out.display.background).toBeUndefined();
		expect(out.rewards.function).toBe('mapcraft-data:advancement/1/done');
		expect(read(m, 'data/mapcraft-data/advancement/1.json')).toBeUndefined();
		expect(done(m, 1)).toContain('function #mapcraft-data:on/advancement/1/done');
		expect(json(m, 2).parent).toBe('minecraft:story/mine_stone');
	});
	it('keeps vanilla conditions as they are, {} included', () => {
		const effects = { effects: { 'minecraft:speed': {}, 'minecraft:haste': {} } };
		const a = fromVanilla([], 'minecraft:nether/all_potions', { parent: 'minecraft:nether/brew_potion', criteria: { all: { trigger: 'minecraft:effects_changed', conditions: effects } }, display: { icon: { id: 'minecraft:milk_bucket' }, title: 'T', description: 'D' } }, {});
		expect(JSON.parse(read(base([a]), 'data/minecraft/advancement/nether/all_potions.json')).criteria.all.conditions).toEqual(effects);
	});
	it('keeps {} under a registry id in a map advancement, drops other empties', () => {
		const a = prog(1, undefined, { criteria: [{ name: 'c', trigger: 'effects_changed', conditions: { effects: { 'minecraft:speed': {}, 'minecraft:haste': { amplifier: '' } }, source: {} } }] });
		expect(JSON.parse(read(base([a]), 'data/mapcraft-data/advancement/1.json')).criteria.c.conditions).toEqual({ effects: { 'minecraft:speed': {}, 'minecraft:haste': {} } });
	});
	it('keeps the background of an overridden root', () => {
		const root = fromVanilla([], 'minecraft:story/root', { criteria: { c: { trigger: 'minecraft:tick' } }, display: { icon: { id: 'minecraft:grass_block' }, title: 'R', description: 'D', background: 'minecraft:gui/advancements/backgrounds/stone' } }, {});
		expect(JSON.parse(read(base([root]), 'data/minecraft/advancement/story/root.json')).display.background).toBe('minecraft:gui/advancements/backgrounds/stone');
	});
	it('warns when the hidden vanilla tabs hide its parent', () => {
		const hide = (list: Advancement[]) => ({ ...base(list), advancement_settings: { hide_vanilla: true } });
		expect(problems(hide([over()]))).toEqual([{ id: 1, level: 'warning', code: 'override_hidden', params: { parent: 'minecraft:story/root' } }]);
		expect(problems(base([over()]))).toEqual([]);
		const root = fromVanilla([], 'minecraft:story/root', { criteria: { c: { trigger: 'minecraft:tick' } }, display: { icon: { id: 'minecraft:grass_block' }, title: 'R', description: 'D' } }, {});
		expect(problems(hide([root, over([root])]))).toEqual([]);
	});
});
