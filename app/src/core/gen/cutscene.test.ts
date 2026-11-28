import { describe, expect, it } from 'vitest';
import { generate } from './cutscene';
import type { MapData } from '../mapFile';

const p = { rx: 0, ry: 0, duration: 1, transition: 'linear' };
const map: MapData = {
	version: 1, triggers: [], music: [], recipes: [], advancements: [],
	cutscenes: [
		{ id: 1, name: 'Say "hi"', tag: '', description: '', duration: 2, position: 0,
			points: [{ ...p, x: 0, y: 64, z: 0 }, { ...p, x: 10, y: 64, z: 0, transition: 'ease_in_out' }, { ...p, x: 30, y: 64, z: 10 }] },
		{ id: 2, name: 'lonely', tag: '', description: '', duration: 0, position: 1, points: [{ ...p, x: 0, y: 0, z: 0 }] },
	],
};

describe('cutscene generator', () => {
	const { datapack, editor } = generate(map);
	const d = 'data/mapcraft-data/function/cutscene';
	it('matches snapshot', () => expect(datapack).toMatchSnapshot());
	it('overlay snapshot', () => expect(editor).toMatchSnapshot());
	it('overlay has 1 bar per segment, marker and label per point', () => {
		const f = editor['data/mapcraft_editor_data/function/overlay/cutscene/1.mcfunction'].trim().split('\n');
		expect(f).toHaveLength(2 + 3 + 3);
		expect(f.at(-1)).toContain('3 · 1 s');
		expect(Object.keys(editor)).toContain('data/mapcraft_editor_data/function/overlay/cutscene/2.mcfunction');
	});
	it('skips cutscenes with fewer than two points', () => expect(Object.keys(datapack).some((k) => k.includes('/2/'))).toBe(false));
	it('spectates the camera and restores through instant_tp', () => {
		const lines = datapack[`${d}/1/player.mcfunction`].split('\n');
		expect(lines).toContain('execute if score @s MC_Cutscene matches 0 if entity @s[tag=!Debug] run spectate @e[tag=Cutscene_1,tag=Cutscene,tag=Camera,sort=nearest,limit=1] @s');
		expect(lines).toContain('execute if score @s MC_Cutscene matches 40.. if entity @s[tag=!Debug] run function mapcraft:built_in/instant_tp/main');
	});
	it('writes CustomName as SNBT', () => expect(datapack[`${d}/1/entity.mcfunction`]).toContain('CustomName:"Say \\"hi\\""}'));
	it('eased segment sums to the distance', () => {
		const xs = datapack[`${d}/1/camera_entity.mcfunction`].split('\n').filter((l) => /matches \d+ run/.test(l)).map((l) => Number(l.split(' ')[10].slice(1)));
		expect(xs.reduce((a, b) => a + b, 0)).toBeCloseTo(20, 4);
	});
});
