import { describe, expect, it } from 'vitest';
import { generate } from './zone';
import { parseMap } from '../mapFile';

const b = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => ({ x1, y1, z1, x2, y2, z2 });
const map = parseMap(JSON.stringify({
	version: 2,
	zones: [
		{ id: 1, name: 'gate', boxes: [b(100, 64, 100, 104, 67, 102), b(103, 64, 100, 108, 67, 106)] },
		{ id: 2, name: 'well', detect: 'feet', boxes: [b(10, 5, -3, 12, 7, -1)] },
		{ id: 3, name: 'cellar "x"', enabled: false, boxes: [b(0, 0, 0, 1, 1, 1)] },
		{ id: 4, name: 'rails', boxes: [b(20, 64, 20, 30, 66, 22)], entities: { types: ['minecraft:minecart', 'minecraft:boat'], tag: 'cart' } },
		{ id: 5, name: 'anything', boxes: [b(50, 60, 50, 52, 62, 52)], entities: { types: [] } },
	],
}));

describe('zone generator', () => {
	const { datapack, editor } = generate(map);
	const f = 'data/mapcraft-data/function/zone';
	const ov = 'data/mapcraft_editor_data/function/overlay/zone';
	it('matches snapshot', () => expect({ datapack, editor }).toMatchSnapshot());
	it('tests every box of a zone, by hitbox or by feet', () => {
		expect(datapack[`${f}/1/test.mcfunction`].match(/run tag @s add mc.zn/g)).toHaveLength(2);
		expect(datapack[`${f}/2/test.mcfunction`]).toContain('if score @s MC_PlayerX matches 10..12 if score @s MC_PlayerY matches 5..7 if score @s MC_PlayerZ matches -3..-1 run tag @s add mc.zn');
	});
	it('pre-filters by distance and keeps the exit reachable', () => {
		const tick = datapack[`${f}/tick.mcfunction`];
		expect(tick).toContain('execute if entity @s[tag=mc.z.1] run function mapcraft-data:zone/1/test');
		expect(tick).toContain('positioned 104.5 66.0 103.5 if entity @s[distance=..');
	});
	it('starts a zone disabled only when it is unset, and writes an empty tag per event', () => {
		expect(datapack[`${f}/init.mcfunction`]).toBe('execute unless score #off3 MC_Zone = #off3 MC_Zone run scoreboard players set #off3 MC_Zone 1\n');
		expect(datapack['data/mapcraft-data/tags/function/on/zone/1/enter.json']).toBe('{"values":[]}\n');
		expect(datapack['data/mapcraft-data/tags/function/on/zone/1/entity_enter.json']).toBeUndefined();
		expect(datapack['data/mapcraft-data/tags/function/on/zone/4/entity_exit.json']).toBe('{"values":[]}\n');
	});
	it('tracks entities once per tick, all of them without technical ones', () => {
		expect(datapack[`${f}/entities.mcfunction`]).toBe('function mapcraft-data:zone/4/track\nfunction mapcraft-data:zone/5/track\n');
		expect(datapack[`${f}/4/track.mcfunction`]).toContain('type=minecraft:boat,tag=cart,tag=!mc.ze.4');
		expect(datapack[`${f}/5/track.mcfunction`]).toContain('type=!player,type=!marker');
		expect(datapack[`${f}/5/track.mcfunction`]).toContain('tag=!mapcraft.cutscene.actor');
	});
	it('draws the overlay and keeps the dialog interface', () => {
		expect(editor[`${ov}/1.mcfunction`].trim().split('\n')).toHaveLength(13);
		expect(editor[`${ov}/1_b1.mcfunction`].trim().split('\n')).toHaveLength(12);
		expect(editor[`${ov}/3.mcfunction`]).toContain('text:"cellar  x · #3 · disabled"');
		expect(editor[`${ov}/3_dialog.mcfunction`]).toBe('function mapcraft_editor:overlay/dialog/zone {id:3,name:"cellar  x",enabled:"off",c1:100031,c2:100032,c3:100033,c4:100034,c5:100035,c7:100037,c8:100038}\n');
		expect(editor[`${ov}/1_edit.mcfunction`]).toBe('function mapcraft_editor:overlay/dialog/zone_edit {id:1,x1:100,y1:64,z1:100,x2:104,y2:67,z2:102}\n');
	});
});
