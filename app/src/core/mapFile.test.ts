import { describe, expect, it } from 'vitest';
import { loadMap, MapFileError, parseMap, saveMap, stringifyMap, type MapData } from './mapFile';

const full: MapData = {
	version: 1,
	info: { name: 'My: map #1', minecraftVersion: '26.3' },
	triggers: [{ id: 1, name: 'door', onlyOnce: true, x1: 0, y1: 64, z1: -3, x2: 5, y2: 70, z2: 2 }],
	cutscenes: [{
		id: 1, name: 'intro', description: 'multi\nline: "text"', end: { mode: 'point', x: 1, y: 64, z: 2, rx: 90, ry: 0 },
		camera: { smooth: true, keys: [
			{ t: 0, x: 0, y: 65.62, z: 0, rx: 0, ry: 90, transition: 'linear', cut: false },
			{ t: 20, x: 5, y: 67.62, z: 1, rx: 10, ry: 45, transition: 'ease', cut: true },
		] }, actors: [], events: [], start: {}, during: {}, end_hook: {},
	}],
	music: [{
		id: 1, name: 'theme', category: 'music', replace: false, subtitle: 'Theme',
		sounds: [{ name: 'mapcraft:theme/a', volume: 0.8, stream: true }],
	}],
	recipes: [{ name: 'r', data: { type: 'crafting_shaped', n: [1, 2] } }],
	advancements: [{ name: 'a', data: { criteria: {} } }],
};

const memFs = () => {
	const files = new Map<string, string>();
	return {
		files,
		readTextFile: async (p: string) => files.get(p) ?? Promise.reject(new Error('ENOENT')),
		writeTextFile: async (p: string, d: string) => void files.set(p, d),
		rename: async (a: string, b: string) => {
			files.set(b, files.get(a)!);
			files.delete(a);
		},
	};
};

describe('mapFile', () => {
	it('round trips through text and through fs without leaving a tmp file', async () => {
		expect(parseMap(stringifyMap(full))).toEqual(full);
		const fs = memFs();
		await saveMap('/m', full, fs);
		expect(await loadMap('/m', fs)).toEqual(full);
		expect([...fs.files.keys()]).toEqual(['/m/mapcraft.yaml']);
	});

	it('loads a minimal file with empty lists', () => {
		expect(parseMap('version: 1\n')).toMatchObject({ version: 1, triggers: [], music: [], recipes: [] });
	});

	it('reports the line of a YAML syntax error', () => {
		const text = 'version: 1\ntriggers:\n  - id: 1\n   name: x\n';
		expect(() => parseMap(text)).toThrow(MapFileError);
		expect(() => parseMap(text)).toThrow(/line 4/);
	});

	it('rejects an unknown version', () => {
		expect(() => parseMap('version: 2\n')).toThrow(/version/);
	});

	it('names the line of a schema error', () => {
		const text = [
			'version: 1', 'triggers:', '  - id: 1', '    name: a', '    onlyOnce: false',
			'    x1: "abc"', '    y1: 0', '    z1: 0', '    x2: 0', '    y2: 0', '    z2: 0',
		].join('\n');
		expect(() => parseMap(text)).toThrow(/line 6/);
	});

	it('migrates v1 cutscene points to keys at absolute times, at eye height', () => {
		const text = [
			'version: 1', 'cutscenes:', '  - id: 1', '    name: a', '    tag: x', '    duration: 3', '    position: 1', '    points:',
			'      - { x: 0, y: 64, z: 0, rx: 0, ry: 0, duration: 1.5, transition: ease_in }',
			'      - { x: 5, y: 64, z: 0, rx: 90, ry: 0, duration: 1.5, transition: linear }',
			'      - { x: 9, y: 70, z: 0, rx: 90, ry: 10, duration: 0, transition: linear }',
		].join('\n');
		expect(parseMap(text).cutscenes).toEqual([{
			id: 1, name: 'a', description: '', end: { mode: 'last' }, camera: { smooth: false, keys: [
				{ t: 0, x: 0, y: 65.62, z: 0, rx: 0, ry: 0, transition: 'ease_in', cut: false },
				{ t: 1.5, x: 5, y: 65.62, z: 0, rx: 90, ry: 0, transition: 'linear', cut: false },
				{ t: 3, x: 9, y: 71.62, z: 0, rx: 90, ry: 10, transition: 'linear', cut: false },
			] }, actors: [], events: [], start: {}, during: {}, end_hook: {},
		}]);
	});

	it('migrates flat camera keys and adds empty tracks and hooks', () => {
		const text = 'version: 1\ncutscenes:\n  - id: 1\n    name: a\n    smooth: true\n    keys:\n      - { t: 0, x: 1, y: 2, z: 3, rx: 4, ry: 5, transition: linear }\n';
		expect(parseMap(text).cutscenes[0]).toMatchObject({ camera: { smooth: true, keys: [{ cut: false }] }, actors: [], events: [], start: {}, during: {}, end_hook: {} });
	});

	it('migrates hyphenated easing names in camera and actor keys', () => {
		const key = (transition: string) => `{ t: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, transition: ${transition} }`;
		const text = `version: 1\ncutscenes:\n  - id: 1\n    name: a\n    keys: [${key('ease-in')}, ${key('ease-out')}, ${key('ease-in-out')}]\n    actors: [{ id: 1, name: a, entity: minecraft:pig, keys: [${key('ease-out')}] }]\n`;
		const scene = parseMap(text).cutscenes[0];
		expect(scene.camera.keys.map((k) => k.transition)).toEqual(['ease_in', 'ease_out', 'ease_in_out']);
		expect(scene.actors[0].keys[0].transition).toBe('ease_out');
	});

	it('validates actor and event constraints', () => {
		const prefix = 'version: 1\ncutscenes:\n  - id: 1\n    name: a\n';
		const valid = parseMap(prefix + '    actors: [{ id: 1, name: guard, entity: minecraft:villager }]\n    events: [{ id: 1, name: bell, t: 1, to: end, command: say hi }]\n').cutscenes[0];
		expect(valid.actors[0]).toMatchObject({ data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [] });
		expect(valid.events[0]).toMatchObject({ to: 'end', command: 'say hi' });
		for (const bad of [
			'    actors: [{ id: 1, name: a, entity: minecraft:player }]',
			'    actors: [{ id: 1, name: a, entity: minecraft:pig, data: bad }]',
			'    actors: [{ id: 1, name: a, entity: minecraft:pig, from: 2, to: 1 }]',
			'    events: [{ id: 1, name: a, t: 2, to: 1 }]',
			'    events: [{ id: 1, name: a, t: 0, command: /say hi }]',
			'    events: [{ id: 1, name: a, t: 0 }, { id: 1, name: b, t: 1 }]',
			'    camera: { keys: [{ t: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, transition: unknown }] }',
		]) expect(() => parseMap(prefix + bad + '\n')).toThrow(MapFileError);
	});

	it('round-trips actor states and loads actors without them', () => {
		const prefix = 'version: 1\ncutscenes:\n  - id: 1\n    name: a\n    actors:\n      - { id: 1, name: a, entity: minecraft:armor_stand';
		expect(parseMap(`${prefix} }\n`).cutscenes[0].actors[0].states).toBeUndefined();
		const states = [{ t: 2, data: '{Pose:{RightArm:[-90f,0f,0f]}}' }, { t: 0, data: '{equipment:{mainhand:{id:"minecraft:bell",count:1}}}' }];
		expect(parseMap(`${prefix}, states: ${JSON.stringify(states)} }\n`).cutscenes[0].actors[0].states).toEqual(states);
		for (const data of ['Pose:{}', '', '{Tags:["x"]}', '{Invisible:1b,Pos:[0d,0d,0d]}', '{"Rotation":[0f,0f]}', '{UUID:[I;1,2,3,4]}']) {
			expect(() => parseMap(`${prefix}, states: ${JSON.stringify([{ t: 1, data }])} }\n`)).toThrow(MapFileError);
		}
		expect(() => parseMap(`${prefix}, states: [{ t: -1, data: '{}' }] }\n`)).toThrow(MapFileError);
	});

	it('validates an actor face and the speaking actor of a dialogue line', () => {
		const prefix = 'version: 1\ncutscenes:\n  - id: 1\n    name: a\n    actors:\n';
		const head = (face: object, entity = 'minecraft:item_display') => `      - { id: 1, name: h, entity: ${entity}, face: ${JSON.stringify(face)} }\n`;
		const eyes = { open: 'my:eyes', closed: 'my:eyes_closed' };
		const lips = { closed: 'my:closed', open: 'my:open', wide: 'my:wide' };
		const face = parseMap(prefix + head({ keys: [{ t: 1, model: 'my:wide' }], blink: 4, eyes, lips })).cutscenes[0].actors[0].face;
		expect(face).toEqual({ keys: [{ t: 1, model: 'my:wide' }], blink: 4, eyes, lips });
		expect(parseMap(prefix + head({})).cutscenes[0].actors[0].face).toEqual({ keys: [], blink: 0 });
		for (const bad of [
			head({ blink: 4 }), head({ lips }, 'minecraft:armor_stand'), head({ eyes: { ...eyes, part: 'head' } }),
			head({ keys: [{ t: 0, model: 'Bad Model' }] }), head({ lips: { closed: 'my:closed' } }),
		]) expect(() => parseMap(prefix + bad)).toThrow(MapFileError);
		const line = (actor: number) => `    dialogue: [{ id: 1, t: 0, actor: ${actor}, text: hi, duration: 1, display: chat }]\n`;
		expect(parseMap(prefix + head({ lips }) + line(1)).cutscenes[0].dialogue?.[0].actor).toBe(1);
		expect(() => parseMap(prefix + head({ lips }) + line(2))).toThrow(/missing actor/);
	});

	it('validates rigs and the rig, bones and face parts of an actor', () => {
		const parts = [
			{ id: 'body', block: 'minecraft:stone', pivot: [0, 0.8, 0], offset: [-0.4, 0, -0.25], scale: [0.8, 1.2, 0.5] },
			{ id: 'head', parent: 'body', item: 'minecraft:paper', model: 'my:head', pivot: [0, 2, 0] },
		];
		const file = (rigParts: object[], actor: object = {}) => `version: 1\nrigs: ${JSON.stringify([{ id: 1, name: 'Golem', parts: rigParts }])}\ncutscenes:\n  - id: 1\n    name: a\n    actors: ${JSON.stringify([{ id: 1, name: 'g', entity: 'minecraft:item_display', rig: 1, ...actor }])}\n`;
		const bones = [{ t: 0, part: 'head', rx: -80, ry: 0, rz: 10, transition: 'ease_out' }];
		const map = parseMap(file(parts, { bones, face: { keys: [{ t: 1, part: 'head', model: 'my:head_open' }] } }));
		expect(map.rigs?.[0].parts).toEqual(parts);
		expect(map.cutscenes[0].actors[0].bones).toEqual(bones);
		expect(parseMap('version: 1\n').rigs).toBeUndefined();
		for (const bad of [
			file([{ ...parts[0], item: 'minecraft:paper' }]), file([{ ...parts[0], block: undefined }]), file([{ ...parts[0], model: 'my:x' }]),
			file([parts[0], { ...parts[1], parent: 'arm' }]), file([parts[0], { ...parts[0] }]), file([{ ...parts[0], id: 'Body' }]),
			file([{ ...parts[0], parent: 'head' }, parts[1]]), file([{ ...parts[0], parent: 'body' }]),
			file(parts, { rig: 2 }), file(parts, { bones: [{ ...bones[0], part: 'arm' }] }),
			file(parts, { face: { keys: [{ t: 1, model: 'my:x' }] } }), file(parts, { face: { keys: [{ t: 1, part: 'body', model: 'my:x' }] } }),
		]) expect(() => parseMap(bad)).toThrow(MapFileError);
		expect(() => parseMap(`version: 1\ncutscenes:\n  - id: 1\n    name: a\n    actors: [{ id: 1, name: g, entity: minecraft:pig, bones: ${JSON.stringify(bones)} }]\n`)).toThrow(/Bones need a rig/);
	});

	it('round-trips dialogue and loads files without it', () => {
		const prefix = 'version: 1\ncutscenes:\n  - id: 1\n    name: a\n';
		expect(parseMap(prefix).cutscenes[0].dialogue).toBeUndefined();
		const lines = [{ id: 1, t: 1, speaker: 'Bob', text: 'a "b"', duration: 2, display: 'chat' }, { id: 2, t: 3, text: 'c', duration: 1, display: 'subtitle' }];
		expect(parseMap(`${prefix}    dialogue: ${JSON.stringify(lines)}\n`).cutscenes[0].dialogue).toEqual(lines);
		for (const bad of [{ ...lines[1], display: 'toast' }, { ...lines[1], duration: -1 }, { ...lines[1], id: 1 }]) expect(() => parseMap(`${prefix}    dialogue: ${JSON.stringify([lines[0], bad])}\n`)).toThrow(MapFileError);
	});

	it('round-trips sounds, fills defaults and loads files without them', () => {
		const prefix = 'version: 1\ncutscenes:\n  - id: 1\n    name: a\n';
		expect(parseMap(prefix).cutscenes[0].sounds).toBeUndefined();
		const full = { id: 1, t: 1, sound: 'minecraft:block.bell.use', source: 'block', volume: 0.5, pitch: 2, at: 3 };
		expect(parseMap(`${prefix}    sounds: ${JSON.stringify([full])}
`).cutscenes[0].sounds).toEqual([full]);
		expect(parseMap(`${prefix}    sounds: [{ id: 2, t: 0, sound: mypack:boom }]
`).cutscenes[0].sounds).toEqual([{ id: 2, t: 0, sound: 'mypack:boom', source: 'master', volume: 1, pitch: 1, at: 'camera' }]);
		for (const bad of [{ ...full, id: 2, source: 'loud' }, { ...full, id: 2, pitch: 2.5 }, { ...full, id: 2, pitch: 0.4 }, { ...full, id: 2, sound: 'Bad Id' }, { ...full, id: 2, at: 'nowhere' }, { ...full, id: 1 }]) expect(() => parseMap(`${prefix}    sounds: ${JSON.stringify([full, bad])}
`)).toThrow(MapFileError);
	});

	it('rejects a point end without its position', () => {
		expect(() => parseMap('version: 1\ncutscenes:\n  - { id: 1, name: a, end: { mode: point, x: 1 } }\n')).toThrow(MapFileError);
	});

	it('rejects unknown top-level keys with their line', () => {
		expect(() => parseMap('version: 1\nfoo: 1\n')).toThrow(/line 2/);
	});
});
