import { describe, expect, it } from 'vitest';
import { generate } from './trigger';
import type { MapData } from '../mapFile';

const map: MapData = {
	version: 1, triggers: [
		{ id: 1, name: 'gate', onlyOnce: true, x1: 100, y1: 64, z1: 100, x2: 104, y2: 67, z2: 102 },
		{ id: 2, name: 'door', onlyOnce: false, x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 },
	],
	cutscenes: [], music: [], recipes: [], advancements: [],
};

describe('trigger generator', () => {
	const { datapack, editor } = generate(map);
	const ov = 'data/mapcraft_editor_data/function/overlay/trigger';
	it('matches snapshot', () => expect({ datapack, editor }).toMatchSnapshot());
	it('draws 12 bars and a label per trigger', () => {
		const lines = editor[`${ov}/1.mcfunction`].trim().split('\n');
		expect(lines).toHaveLength(13);
		expect(lines[12]).toContain('text:"gate · #1 · once"');
		expect(editor[`${ov}/tick.mcfunction`].split('\n')[0]).toContain('positioned 102.5 66 101.5 ');
	});
	it('sanitizes quotes and backslashes in the label', () => {
		const m = { ...map, triggers: [{ ...map.triggers[0], name: 'a"b\\c' }] };
		const label = generate(m).editor[`${ov}/1.mcfunction`].trim().split('\n')[12];
		expect(label).toContain('text:"a b c · #1');
	});
	it('dispatches onlyOnce triggers behind a tag check', () => {
		expect(datapack['data/mapcraft-data/function/trigger/execute.mcfunction'].split('\n')[0])
			.toBe('execute if score @s MC_Trigger matches 1 unless entity @s[tag=Trigger1] run function mapcraft-data:trigger/1/execute_only_once');
	});
});
