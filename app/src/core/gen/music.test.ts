import { describe, expect, it } from 'vitest';
import { generate } from './music';
import type { MapData } from '../mapFile';

const map: MapData = {
	version: 1, triggers: [], cutscenes: [], recipes: [], advancements: [],
	music: [
		{ id: 1, name: 'village_theme', category: 'music', replace: false, subtitle: 'Village theme',
			sounds: [{ name: 'mapcraft:music/village', type: 'file', volume: 0.8, stream: true }, { name: 'mapcraft:music/plain' }, { name: '' }] },
		{ id: 2, name: 'ding', category: 'none', sounds: [] },
	],
};

describe('music generator', () => {
	const { resourcepack, datapack } = generate(map);
	it('matches snapshot', () => expect({ resourcepack, datapack }).toMatchSnapshot());
	it('writes a sounds.json event', () => {
		const json = JSON.parse(resourcepack['assets/mapcraft/sounds.json']);
		expect(json.village_theme).toEqual({
			replace: false, subtitle: 'Village theme',
			sounds: [{ name: 'mapcraft:music/village', type: 'file', volume: 0.8, stream: true }, 'mapcraft:music/plain'],
		});
	});
	it('writes a playsound line', () => {
		expect(datapack['data/mapcraft-data/function/music/1.mcfunction'].split('\n')[0])
			.toBe('execute if score @s MC_MusicTime matches 1 run playsound mapcraft:village_theme music @s ~ ~ ~');
		expect(datapack['data/mapcraft-data/function/music/2.mcfunction']).toContain('playsound mapcraft:ding master');
	});
});
