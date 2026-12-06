import { describe, expect, it } from 'vitest';
import { generate } from './advancement';
import type { MapData } from '../mapFile';

const node = (name: string, trigger: string, conditions: unknown) => ({
	display: { title: { text: name, color: 'gold', bold: false }, description: { text: 'd' }, icon: { item: 'minecraft:stone' }, frame: 'task', show_toast: true, announce_to_chat: false, hidden: false },
	criteria: [{ name: 'c', trigger, conditions }, { name: 'gone', trigger: 'killed_by_crossbow', conditions: {} }],
	requirements: [['c', 'gone']],
	rewards: { experience: 0, function: '' },
});

const map: MapData = {
	version: 2, triggers: [], cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [],
	advancements: [{
		name: 'My Quest',
		data: {
			background: 'minecraft:textures/gui/advancements/backgrounds/stone.png',
			data: {
				id: '0', data: node('root', 'tick', {}),
				children: [{ id: '1', data: node('kill', 'player_killed_entity', { entity: { 'minecraft:entity_type': 'minecraft:creeper' } }) }],
			},
		},
	}],
};

describe('advancement generator', () => {
	const { datapack } = generate(map);
	it('matches snapshot', () => expect(datapack).toMatchSnapshot());
	it('wraps context entities, links the parent and drops unknown triggers', () => {
		const kill = JSON.parse(datapack['data/mapcraft-data/advancement/my_quest/1.json']);
		expect(kill.parent).toBe('mapcraft-data:my_quest/root');
		expect(kill.criteria.c.conditions.entity).toEqual({ type: 'minecraft:entity_properties', entity: 'this', predicate: { 'minecraft:entity_type': 'minecraft:creeper' } });
		expect(kill.criteria.gone).toBeUndefined();
		expect(kill.requirements).toEqual([['c']]);
		expect(JSON.parse(datapack['data/mapcraft-data/advancement/my_quest/root.json']).display.background).toBe('minecraft:gui/advancements/backgrounds/stone');
	});
	it('wraps each victims entry', () => {
		const m: MapData = { ...map, advancements: [{ name: 'v', data: { data: { id: '0', data: node('r', 'channeled_lightning', { victims: [{ 'minecraft:entity_type': 'minecraft:villager' }] }) } } }] };
		const json = JSON.parse(generate(m).datapack['data/mapcraft-data/advancement/v/root.json']);
		expect(json.criteria.c.conditions.victims[0].type).toBe('minecraft:entity_properties');
	});
});
