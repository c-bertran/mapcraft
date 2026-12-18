import { describe, expect, it } from 'vitest';
import { MapFileError, parseMap } from '../mapFile';
import { generate } from './npc';

const sound = { id: 1, path: 'voice/hi', kind: 'voice', text: 'Hi', variants: [{ file: 'voice/hi' }] };
const line = (id: number, rest: object = {}) => ({ id, text: `line ${id}`, ...rest });
const npc = (rest: object = {}, id = 1) => ({
	id, name: 'Mira "the" guard', skin: { type: 'player', name: 'Notch' }, x: 10, y: 64, z: -3.25, rx: 90,
	entries: [{ when: { flag: 'keys', op: 'ge', value: 1 }, line: 2 }, { line: 1 }],
	lines: [
		line(1, { voice: 'voice/hi', effects: [{ type: 'flag', flag: 'keys', op: 'add', value: -2 }], choices: [
			{ text: 'Yes', next: 2, effects: [{ type: 'flag', flag: 'seen', op: 'set', value: 1 }, { type: 'flow', flow: 1 }] },
			{ text: 'Key?', when: { flag: 'keys', op: 'ne', value: 0 }, effects: [{ type: 'cutscene', cutscene: 1 }] },
		] }),
		line(2, { speaker: 'player', next: 1 }),
	],
	...rest,
});
const doc = (npcs: object[], extra: object = {}) => parseMap(JSON.stringify({
	version: 2,
	zones: [{ id: 1, name: 'z', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }],
	cutscenes: [{ id: 1, name: 'c' }],
	sounds: { events: [sound] },
	flags: [{ name: 'keys', scope: 'map' }, { name: 'seen', scope: 'player' }],
	flows: [{ id: 1, name: 'f', enabled: true, nodes: [], links: [] }],
	npcs,
	...extra,
}));

describe('npc schema', () => {
	it('defaults the optional fields and keeps old maps unchanged', () => {
		const n = doc([npc({ timbre: 'minecraft:entity.villager.ambient' })]).npcs?.[0];
		expect(n).toMatchObject({ look: true, glow: true, lines: [{ speaker: 'npc' }, { speaker: 'player' }] });
		expect(parseMap('version: 2\n').npcs).toBeUndefined();
	});
	it('rejects the bad references', () => {
		const bad = (npcs: object[], why: RegExp | typeof MapFileError, extra?: object) => expect(() => doc(npcs, extra)).toThrow(why);
		bad([npc(), npc()], /NPC ids must be unique/);
		bad([npc({ lines: [line(1), line(1)] })], /same id/);
		bad([npc({ entries: [{ line: 9 }] })], /missing line/);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { next: 9 })] })], /missing line/);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { choices: [{ text: 'x', next: 9 }] })] })], /missing line/);
		bad([npc({ zone: 2 })], /missing zone/);
		bad([npc({ entries: [{ when: { flag: 'nope', op: 'eq', value: 1 }, line: 1 }], lines: [line(1)] })], /missing flag/);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { effects: [{ type: 'flag', flag: 'nope', op: 'set', value: 1 }] })] })], /missing flag/);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { effects: [{ type: 'flow', flow: 9 }] })] })], /missing flow/);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { effects: [{ type: 'cutscene', cutscene: 9 }] })] })], /missing cutscene/);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { voice: 'voice/nobody' })] })], /missing voice/);
		bad([npc({ skin: { type: 'player', name: 'not valid!' } })], MapFileError);
		bad([npc({ entries: [{ line: 1 }], lines: [line(1, { text: '' })] })], MapFileError);
	});
});

describe('npc generator', () => {
	const { datapack } = generate(doc([npc({ timbre: 'minecraft:entity.villager.ambient', zone: 1 }), npc({ look: false, glow: false, skin: { type: 'texture', texture: 'mymap:entity/npc/tom' }, lines: [line(1)], entries: [{ line: 1 }] }, 2)]));
	const f = 'data/mapcraft-data/function/npc';
	const at = (path: string) => datapack[`${f}/${path}.mcfunction`];
	it('matches snapshot', () => expect(datapack).toMatchSnapshot());
	it('writes the positions with a decimal point at every load, after killing the old entities', () => {
		expect(at('load')).toContain('kill @e[type=minecraft:mannequin,tag=mapcraft.npc]');
		expect(at('load')).toContain('data modify storage mapcraft:npc p1 set value {x:10.0d,y:64.0d,z:-3.25d,rx:90.0f}');
	});
	it('spawns the mannequin and its separate click entity', () => {
		expect(at('1/spawn')).toContain('profile:"Notch"');
		expect(at('2/spawn')).toContain('profile:{texture:"mymap:entity/npc/tom"}');
		expect(at('1/spawn')).toContain('$summon minecraft:interaction $(x) $(y) $(z) {width:0.8f,height:2.0f,response:1b,Tags:["mapcraft.npc.click","mapcraft.npc.1"]}');
		expect(at('1/spawn')).toContain('MC_NpcId 1');
	});
	it('keeps an NPC where it should be present, in its zone only', () => {
		expect(at('1/presence')).toContain('execute unless entity @a[tag=mc.z.1] run scoreboard players set #want MC_Npc 0');
		expect(at('1/presence')).toContain('#hide1 MC_Npc matches 1');
		expect(at('1/presence')).toContain('#busy1 MC_Npc matches 1');
		expect(at('2/presence')).not.toContain('mc.z.');
	});
	it('looks and glows only when asked', () => {
		expect(at('1/tick')).toContain('execute anchored eyes if entity @p[distance=..4] run rotate @s facing entity @p eyes');
		expect(at('1/tick')).toContain('"MC.npc.talk"');
		expect(at('2/tick')).not.toContain('rotate');
		expect(at('2/tick')).not.toContain('actionbar');
	});
	it('starts the first matching entry, after the talk event', () => {
		expect(at('1/talk')).toBe('function #mapcraft-data:on/npc/1/talk\nexecute if score #keys MC_Flag matches 1.. run return run function mapcraft-data:npc/1/line/2\nreturn run function mapcraft-data:npc/1/line/1\n');
	});
	it('starts at the first line when no entry matches or none is written', () => {
		const talk = (rest: object) => generate(doc([npc(rest)])).datapack['data/mapcraft-data/function/npc/1/talk.mcfunction'];
		expect(talk({ lines: [line(3), line(4)], entries: [] })).toBe('function #mapcraft-data:on/npc/1/talk\nfunction mapcraft-data:npc/1/line/3\n');
		expect(talk({ lines: [line(3)], entries: [{ line: 3 }] })).toBe('function #mapcraft-data:on/npc/1/talk\nreturn run function mapcraft-data:npc/1/line/3\n');
	});
	it('builds the buttons of a line and falls back to Continue or Close', () => {
		const l = at('1/line/1');
		expect(l).toContain('scoreboard players remove #keys MC_Flag 2');
		expect(l).toContain('function mapcraft:sound/say {sound:"voice/hi"}');
		expect(l).toContain('playsound minecraft:entity.villager.ambient voice @s');
		expect(l).toContain('execute unless score #keys MC_Flag matches 0 run data modify storage mapcraft:npc d.actions append');
		expect(l).toContain('trigger MC_Npc set 2');
		expect(l).toContain('execute if score #n MC_Npc matches 0 run data modify storage mapcraft:npc d.actions append value {label:{translate:"MC.npc.close"');
		expect(l.endsWith('function mapcraft:npc/dialog with storage mapcraft:npc d\n')).toBe(true);
		expect(at('1/line/2')).toContain('title:{translate:"MC.npc.you",fallback:"You"}');
		expect(at('1/line/2')).toContain('trigger MC_Npc set 3');
		expect(at('1/line/2')).not.toContain('playsound');
	});
	it('numbers the buttons per map and dispatches each to its choice', () => {
		expect(at('dispatch')).toBe('execute if score @s MC_Npc matches 1 run function mapcraft-data:npc/c/1\nexecute if score @s MC_Npc matches 2 run function mapcraft-data:npc/c/2\nexecute if score @s MC_Npc matches 3 run function mapcraft-data:npc/c/3\nscoreboard players set @s MC_Npc 0\n');
		expect(at('c/1')).toBe('scoreboard players set @s mcf.seen 1\nfunction #mapcraft-data:on/flag/seen\nfunction mapcraft-data:flow/1/entry\nfunction mapcraft-data:npc/1/line/2\n');
		expect(at('c/2')).toBe('function mapcraft:cutscene/play {id:1}\n');
		expect(at('c/3')).toBe('function mapcraft-data:npc/1/line/1\n');
	});
	it('runs the choices every tick and the presence every 10', () => {
		expect(at('tick')).toContain('scoreboard players enable @a MC_Npc');
		expect(at('tick')).toContain('execute if score #t MC_Npc matches 10.. run function mapcraft-data:npc/presence');
		expect(at('presence')).toContain('function mapcraft-data:npc/2/presence');
	});
	it('adds the talk event tag through the flow generator', async () => {
		const { generate: flow } = await import('./flow');
		expect(Object.keys(flow(doc([npc()])).datapack)).toContain('data/mapcraft-data/tags/function/on/npc/1/talk.json');
	});
});
