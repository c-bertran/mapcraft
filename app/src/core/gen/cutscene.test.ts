import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixture, dir as fixtureDir } from '../../../../tests/boot/cutscene-fixture';
import { frames, generate, prepare, sample } from './cutscene';
import { parseMap } from '../mapFile';

const k = { rx: 0, ry: 0, transition: 'linear' as const };
const map = parseMap(JSON.stringify({
	version: 2, zones: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [], advancements: [],
	cutscenes: [
		{ id: 1, name: 'intro', description: '', end: { mode: 'origin' }, camera: { smooth: false,
			keys: [{ ...k, t: 0, x: 0, y: 64, z: 0 }, { ...k, t: 1, x: 10, y: 64, z: 0, transition: 'ease_in_out' }, { ...k, t: 2, x: 30, y: 64, z: 10 }] } },
		{ id: 2, name: 'lonely', description: '', end: { mode: 'last' }, camera: { smooth: false, keys: [{ ...k, t: 0, x: 0, y: 0, z: 0 }] } },
		{ id: 3, name: 'empty', description: '', end: { mode: 'origin' }, camera: { smooth: false, keys: [] } },
		{ id: 4, name: 'to', description: '', end: { mode: 'point', x: 5, y: 64, z: -3, rx: 90, ry: 0 }, camera: { smooth: false, keys: [{ ...k, t: 0, x: 0, y: 0, z: 0 }] } },
	],
}));
const d = 'data/mapcraft-data/function/cutscene';
const framesOf = (init: string) => [...init.matchAll(/\{p:"([^"]+)"\}/g)].map((m) => m[1].split(' ').map(Number));

describe('cutscene generator', () => {
	const { datapack, editor } = generate(map);
	it('overlay snapshot', () => expect(editor).toMatchSnapshot());

	it('calls the event tags of the flows after its start and end functions', () => {
		expect(datapack[`${d}/1/on_start.mcfunction`]).toBe('function mapcraft-data:cutscene/1/start\nfunction #mapcraft-data:on/cutscene/1/start\n');
		expect(datapack[`${d}/1/on_end.mcfunction`]).toBe('function mapcraft-data:cutscene/1/end\nfunction #mapcraft-data:on/cutscene/1/end\n');
	});
	it('stores one absolute frame per tick, from 0 to the last key', () => {
		const f = framesOf(datapack[`${d}/1/init.mcfunction`]);
		expect(f).toHaveLength(41);
		expect(f[0]).toEqual([0, 64, 0, 0, 0]);
		expect(f[10]).toEqual([5, 64, 0, 0, 0]); // linear first half
		expect(f[20]).toEqual([10, 64, 0, 0, 0]);
		expect(f[40]).toEqual([30, 64, 10, 0, 0]);
		expect(f[25][0]).toBeLessThan(15); // ease-in-out starts slow
		expect(datapack[`${d}/1/init.mcfunction`]).toContain('scoreboard players set @s MC_CutsceneLen 40\n');
	});

	it('writes plain decimals with a point, never an exponent', () => {
		const init = generate({ ...map, cutscenes: [{ ...map.cutscenes[0], camera: { smooth: false, keys: [{ ...k, cut: false, t: 0, x: 0.00001, y: 3, z: -2 }, { ...k, cut: false, t: 0.05, x: 1e7, y: 3, z: -2 }] } }] }).datapack[`${d}/1/init.mcfunction`];
		expect(init).toContain('{p:"0.0 3.0 -2.0 0.0 0.0"}');
		expect(init).toContain('{p:"10000000.0 3.0 -2.0 0.0 0.0"}');
		expect(init).not.toMatch(/e[+-]?\d/i);
	});

	it('turns the short way across ±180', () => {
		const ks = prepare([{ ...k, t: 0, x: 0, y: 0, z: 0, rx: 170 }, { ...k, t: 1, x: 0, y: 0, z: 0, rx: -170 }]);
		expect(ks[1].rx).toBe(190);
		expect(sample(ks, 0.5, false)[3]).toBe(180);
	});

	it('emits dialogue lines for each display, escaping the text', () => {
		const line = { id: 1, t: 0.1, text: 'He said "hi" \\ \n bye', duration: 1 };
		const gen = (dialogue: object[]) => generate({ ...fixture, cutscenes: [{ ...fixture.cutscenes[0], events: [], actors: fixture.cutscenes[0].actors.slice(0, 2), dialogue: dialogue as never }] }).datapack;
		const at2 = (dialogue: object[]) => gen(dialogue)[`${d}/77/tick/2.mcfunction`];
		const who = 'execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run';
		expect(at2([{ ...line, speaker: 'Bob', display: 'chat' }])).toBe(`${who} tellraw @s "Bob: He said \\"hi\\" \\\\ bye"\n`);
		const title = at2([{ ...line, speaker: 'Bob', display: 'title' }]);
		expect(title).toContain(`${who} title @s times 5 20 5`);
		expect(title).toContain('title @s title "Bob"');
		expect(at2([{ ...line, display: 'title' }])).toContain('title @s title ""');
		const bar = gen([{ ...line, display: 'subtitle' }]);
		expect(bar[`${d}/77/each.mcfunction`]).toContain('matches 2..10 run title @s actionbar "He said');
		expect(bar[`${d}/77/tick/2.mcfunction`]).toBeUndefined();
	});

	it('shows a voice line with the text of its sound and plays it from the speaking actor', () => {
		const sounds = { ...fixture.sounds, events: [{ id: 1, path: 'voice/bob/hi', kind: 'voice' as const, speaker: 'Bob', text: 'Hi', length: 0.5, variants: [{ file: 'voice/bob/hi' }] }] };
		const gen = (line: object) => generate({ ...fixture, sounds, cutscenes: [{ ...fixture.cutscenes[0], events: [], actors: fixture.cutscenes[0].actors.slice(0, 2), dialogue: [{ id: 1, t: 0.1, voice: 'voice/bob/hi', ...line } as never] }] }).datapack;
		const viewer = '@a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId';
		const fromActor = gen({ display: 'subtitle', actor: 1 });
		expect(fromActor[`${d}/77/each.mcfunction`]).toContain('matches 2..10 run title @s actionbar "Bob: Hi"');
		expect(fromActor[`${d}/77/tick/2.mcfunction`]).toContain(`at @s as ${viewer} run playsound mapcraft:voice/bob/hi voice @s ~ ~ ~ 1 1`);
		expect(gen({ display: 'chat' })[`${d}/77/tick/2.mcfunction`]).toBe(`execute as ${viewer} run tellraw @s "Bob: Hi"\nexecute as ${viewer} at @s run playsound mapcraft:voice/bob/hi voice @s ~ ~ ~ 1 1\n`);
	});

	it('plays sounds to each viewer, from the camera or from an actor', () => {
		const s = { id: 1, t: 0.1, sound: 'minecraft:block.bell.use', source: 'block' as const, volume: 0.8, pitch: 1.5 };
		const at2 = (sounds: object[]) => generate({ ...fixture, cutscenes: [{ ...fixture.cutscenes[0], events: [], actors: fixture.cutscenes[0].actors.slice(0, 2), sounds: sounds as never }] }).datapack[`${d}/77/tick/2.mcfunction`];
		const viewer = '@a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId';
		expect(at2([{ ...s, at: 'camera' }])).toBe(`execute as ${viewer} at @s run playsound minecraft:block.bell.use block @s ~ ~ ~ 0.8 1.5
`);
		expect(at2([{ ...s, at: 1 }])).toBe(`execute as @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=77,MC_CutsceneActor=1}] if score @s MC_CutsceneId = #id MC_CutsceneId at @s as ${viewer} run playsound minecraft:block.bell.use block @s ~ ~ ~ 0.8 1.5
`);
		expect(at2([{ ...s, at: 99 }])).toBeUndefined();
	});

	it('merges an actor state after its spawn line, and drops one outside its window', () => {
		const gen = (states: object[]) => generate({ ...fixture, cutscenes: [{ ...fixture.cutscenes[0], events: [], actors: fixture.cutscenes[0].actors.map((a) => a.id === 3 ? { ...a, states: states as never } : a) }] }).datapack;
		const line = (data: string) => `execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches 3 run data merge entity @s ${data}`;
		const files = gen([{ t: 0, data: '{CustomNameVisible:1b}' }, { t: 0.1, data: '{Small:1b}' }, { t: 5, data: '{Marker:1b}' }]);
		const t0 = files[`${d}/77/tick/0.mcfunction`].split('\n');
		expect(t0.findIndex((l) => l.includes('summon minecraft:armor_stand'))).toBeLessThan(t0.indexOf(line('{CustomNameVisible:1b}')));
		expect(files[`${d}/77/tick/2.mcfunction`]).toBe(line('{Small:1b}') + '\n');
		expect(files[`${d}/77/init.mcfunction`]).toMatch(/\[\{p:"[^"]*",e:1b\},\{p:"[^"]*"\},\{p:"[^"]*",e:1b\}/); // the state tick is a flagged frame
		expect(files[`${d}/77/each.mcfunction`]).toContain('# Actor 3 state at 5 s is outside its window');
		expect(Object.values(files).join('\n')).not.toContain('{Marker:1b}');
	});

	it('swaps the item model of a face actor on its key tick and flags that frame', () => {
		const files = generate(fixture).datapack;
		expect(files[`${d}/77/tick/3.mcfunction`]).toBe('execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches 4 run data merge entity @s {item:{components:{"minecraft:item_model":"mapcraft:test/face_open"}}}\n');
		expect(files[`${d}/77/init.mcfunction`]).toMatch(/\[(\{p:"[^"]*"(,e:1b)?\},){3}\{p:"[^"]*",e:1b\}/); // frame 3 is flagged
	});

	it('summons a rig actor as an invisible root whose parts ride it', () => {
		const files = generate(fixture).datapack;
		expect(files[`${d}/77/tick/4.mcfunction`]).toContain('summon minecraft:item_display run function mapcraft-data:cutscene/77/actor/5/spawn');
		const spawn = files[`${d}/77/actor/5/spawn.mcfunction`].split('\n');
		expect(spawn.slice(-5, -1)).toEqual(['tag @s add mapcraft.cutscene.rig.new', 'execute summon minecraft:block_display run function mapcraft-data:cutscene/77/actor/5/part/body', 'execute summon minecraft:block_display run function mapcraft-data:cutscene/77/actor/5/part/arm', 'tag @s remove mapcraft.cutscene.rig.new']);
		expect(files[`${d}/77/actor/5/part/body.mcfunction`]).toBe([
			'data merge entity @s {block_state:"minecraft:stone",transformation:{left_rotation:[0.0f,0.0f,0.0f,1.0f],right_rotation:[0f,0f,0f,1f],translation:[-0.3f,0.0f,-0.2f],scale:[0.6f,1.0f,0.4f]},interpolation_duration:0}',
			'tag @s add mapcraft.cutscene.part', 'tag @s add mapcraft.cutscene.p.body', 'ride @s mount @e[tag=mapcraft.cutscene.rig.new,limit=1]', '',
		].join('\n'));
	});

	it('moves a bone every 4 ticks over 4 ticks, and only the parts that move', () => {
		const files = generate(fixture).datapack;
		expect(files[`${d}/77/tick/5.mcfunction`]).toBe('execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches 5 on passengers if entity @s[tag=mapcraft.cutscene.p.arm] run data merge entity @s {transformation:{left_rotation:[-0.7071f,0.0f,0.0f,0.7071f],right_rotation:[0f,0f,0f,1f],translation:[0.3f,0.8f,0.8f],scale:[0.2f,0.8f,0.2f]},interpolation_duration:4,start_interpolation:0}\n'); // from tick 4 the arm turns to -90 deg about x, reached at tick 9
		expect(Object.values(files).join('\n')).not.toContain('p.body]');
		expect(files[`${d}/77/tick/9.mcfunction`]).toBeUndefined(); // already at -90
	});

	it('rounds the length to whole ticks', () => {
		const c = { ...map.cutscenes[0], camera: { smooth: false, keys: [{ ...k, cut: false, t: 0, x: 0, y: 0, z: 0 }, { ...k, cut: false, t: 0.1 + 0.2, x: 1, y: 0, z: 0 }] } };
		expect(frames(c)).toHaveLength(7);
	});

	it('smooth passes through every key and curves between them', () => {
		const c = { ...map.cutscenes[0], camera: { smooth: true, keys: map.cutscenes[0].camera.keys.map((e) => ({ ...e, transition: 'linear' as const })) } };
		const f = frames(c);
		expect(f[20].slice(0, 3)).toEqual([10, 64, 0]);
		expect(f[40].slice(0, 3)).toEqual([30, 64, 10]);
		expect(f[30][0]).toBeCloseTo(20.625, 3); // a straight line would give x = 20
	});

	it('holds the previous shot then jumps at a cut', () => {
		const c = { ...map.cutscenes[0], camera: { smooth: false, keys: map.cutscenes[0].camera.keys.map((key, i) => ({ ...key, cut: i === 2 })) } };
		const f = frames(c);
		expect(f[39][0]).toBe(10);
		expect(f[40][0]).toBe(30);
		expect(generate({ ...map, cutscenes: [c] }).datapack[`${d}/1/init.mcfunction`]).toContain(',c:1b}');
	});

	it('smooth interpolation does not use keys across a cut', () => {
		const keys = map.cutscenes[0].camera.keys;
		const c = { ...map.cutscenes[0], camera: { smooth: true, keys: keys.map((key, i) => ({ ...key, cut: i === 2 })) } };
		const altered = { ...c, camera: { ...c.camera, keys: c.camera.keys.map((key, i) => i === 2 ? { ...key, x: 10000 } : key) } };
		expect(frames(c)[10]).toEqual(frames(altered)[10]);
	});

	it('defaults actor presence to the cutscene and flags display interpolation', () => {
		const files = generate(fixture).datapack;
		const actor = files[`${d}/77/actor/1/spawn.mcfunction`];
		expect(actor).toContain('teleport_duration:3');
		expect(actor).toContain('MC_CutsceneLen 10');
		expect(files[`${d}/77/tick/0.mcfunction`]).toContain('summon minecraft:item_display');
	});

	it('emits span, inline and file events in the correct functions', () => {
		const c = { ...fixture.cutscenes[0], events: [...fixture.cutscenes[0].events, { id: 3, name: 'file', t: 0.2 }] };
		const files = generate({ ...fixture, cutscenes: [c] }).datapack;
		expect(files[`${d}/77/each.mcfunction`]).toContain('matches 2..6 run scoreboard players add #span');
		expect(files[`${d}/77/tick/2.mcfunction`]).toContain('run scoreboard players add #once');
		expect(files[`${d}/77/tick/4.mcfunction`]).toContain('function mapcraft-data:cutscene/77/event/3');
	});

	it('waits for the first frame chunk, sends viewers there and ends per mode', () => {
		expect(datapack[`${d}/1/ready.mcfunction`]).toBe('execute if loaded 0 64 0 run scoreboard players set @s MC_CutsceneTick 0\nexecute if score @s MC_CutsceneTick matches 0 run tp @s 0.0 64.0 0.0 0.0 0.0\n');
		expect(datapack[`${d}/1/goto.mcfunction`]).toBe('tp @s 0.0 64.0 0.0 0.0 0.0\n');
		expect(datapack[`${d}/1/leave.mcfunction`]).toBe('function mapcraft:built_in/cutscene/home/load\n');
		expect(datapack[`${d}/2/leave.mcfunction`]).toContain('run tp @s ~ ~-1.62 ~ ~ ~');
		expect(datapack[`${d}/4/leave.mcfunction`]).toBe('tp @s 5.0 64.0 -3.0 90.0 0.0\n');
		expect(datapack[`${d}/2/init.mcfunction`]).toContain('MC_CutsceneLen 0\n');
	});

	it('generates nothing for a cutscene without keys', () => expect(Object.keys(datapack).some((p) => p.includes('/3/'))).toBe(false));

	it('keeps start, during and end as user files', () => {
		for (const f of ['start', 'during', 'end']) expect(datapack[`${d}/1/${f}.mcfunction`]).toBe(`# Cutscene 1 ${f}: runs as each viewer\n`);
	});

	it('matches the cutscene the boot tests play (node tests/boot/cutscene-fixture.ts rewrites it)', () => {
		for (const [path, text] of Object.entries(generate(fixture).datapack))
			expect(readFileSync(join(fixtureDir, path), 'utf8'), path).toBe(text);
	});

	it('overlay has 1 bar per segment, a look bar and a label per key', () => {
		const f = editor['data/mapcraft_editor_data/function/overlay/cutscene/1.mcfunction'].trim().split('\n');
		expect(f).toHaveLength(2 + 3 + 3);
		expect(f.at(-1)).toContain('3 · 2 s');
		const smooth = generate({ ...map, cutscenes: [{ ...map.cutscenes[0], camera: { ...map.cutscenes[0].camera, smooth: true } }] }).editor['data/mapcraft_editor_data/function/overlay/cutscene/1.mcfunction'];
		expect(smooth.trim().split('\n')).toHaveLength(16 + 3 + 3);
	});
});
