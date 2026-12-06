import { describe, expect, it } from 'vitest';
import { generate } from './trigger';
import type { MapData } from '../mapFile';

const map: MapData = {
	version: 2, triggers: [
		{ id: 1, name: 'gate', onlyOnce: true, x1: 100, y1: 64, z1: 100, x2: 104, y2: 67, z2: 102 },
		{ id: 2, name: 'door', onlyOnce: false, x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 },
	],
	cutscenes: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [], advancements: [],
};

describe('trigger generator', () => {
	const { datapack, editor } = generate(map);
	const ov = 'data/mapcraft_editor_data/function/overlay/trigger';
	it('matches snapshot', () => expect({ datapack, editor }).toMatchSnapshot());
	it('draws 12 bars and a label per trigger', () => {
		const lines = editor[`${ov}/1.mcfunction`].trim().split('\n');
		expect(lines).toHaveLength(13);
		expect(lines[12]).toContain('text:"gate · #1 · once"');
		expect(editor[`${ov}/tick.mcfunction`].split('\n')[0]).toContain('positioned 102.5 66.0 101.5 ');
	});
	it('sanitizes quotes and backslashes in the label', () => {
		const m = { ...map, triggers: [{ ...map.triggers[0], name: 'a"b\\c' }] };
		const label = generate(m).editor[`${ov}/1.mcfunction`].trim().split('\n')[12];
		expect(label).toContain('text:"a b c · #1');
	});
	it('generates the dialog call and teleport per trigger', () => {
		expect(editor[`${ov}/1_dialog.mcfunction`]).toBe('function mapcraft_editor:overlay/dialog/trigger {id:1,name:"gate",once:"on",c1:100011,c2:100012,c3:100013,c4:100014,c5:100015}\n');
		expect(editor[`${ov}/2_dialog.mcfunction`]).toContain('once:"off",c1:100021');
		expect(editor[`${ov}/1_tp.mcfunction`]).toBe('tp @s 102.5 64 101.5\n');
		expect(editor[`${ov}/1_edit.mcfunction`]).toBe('function mapcraft_editor:overlay/dialog/trigger_edit {id:1,x1:100,y1:64,z1:100,x2:104,y2:67,z2:102}\n');
	});
	it('dispatches onlyOnce triggers behind a tag check', () => {
		expect(datapack['data/mapcraft-data/function/trigger/execute.mcfunction'].split('\n')[0])
			.toBe('execute if score @s MC_Trigger matches 1 unless entity @s[tag=Trigger1] run function mapcraft-data:trigger/1/execute_only_once');
	});
});
