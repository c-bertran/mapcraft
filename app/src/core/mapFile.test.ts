import { describe, expect, it } from 'vitest';
import { loadMap, MapFileError, parseMap, saveMap, stringifyMap, type MapData } from './mapFile';

const full: MapData = {
	version: 2,
	info: { name: 'My: map #1', minecraftVersion: '26.3' },
	zones: [{ id: 1, name: 'door', boxes: [{ x1: 0, y1: 64, z1: -3, x2: 5, y2: 70, z2: 2 }], detect: 'feet', enabled: false, entities: { types: ['minecraft:minecart'], tag: 'cart' } }],
	cutscenes: [{
		id: 1, name: 'intro', description: 'multi\nline: "text"', end: { mode: 'point', x: 1, y: 64, z: 2, rx: 90, ry: 0 },
		camera: { smooth: true, keys: [
			{ t: 0, x: 0, y: 65.62, z: 0, rx: 0, ry: 90, transition: 'linear', cut: false },
			{ t: 20, x: 5, y: 67.62, z: 1, rx: 10, ry: 45, transition: 'ease', cut: true },
		] }, actors: [], events: [], start: {}, during: {}, end_hook: {},
	}],
	sounds: {
		settings: { mute_vanilla_music: true, spawn_music: 3 },
		events: [
			{ id: 1, path: 'music/theme', kind: 'music', subtitle: 'Theme', loop: true, length: 42.5, variants: [{ file: 'music/theme', volume: 0.8, stream: true }] },
			{ id: 2, path: 'voice/guard/halt', kind: 'voice', speaker: 'Guard', text: 'Halt!', variants: [{ file: 'voice/guard/halt' }] },
			{ id: 4, path: 'minecraft:music.game', kind: 'music', replace: true, variants: [{ file: 'music/theme', stream: true }] },
			{ id: 5, path: 'sfx/step', kind: 'sfx', source: 'player', range: 8, variants: [{ file: 'sfx/step_01' }, { file: 'sfx/step_02', weight: 2, pitch: 0.9 }, { event: 'minecraft:block.grass.step' }] },
		],
		lists: [{ id: 3, name: 'Village', tracks: ['music/theme'], order: 'shuffle', loop: true, gap: 4 }],
		areas: [{ id: 1, zone: 1, music: 3, priority: 1, now: true }],
	},
	recipes: [{ name: 'r', data: { type: 'crafting_shaped', n: [1, 2] } }],
	advancements: [
		{ id: 1, kind: 'progress', name: 'Root', display: { icon: 'minecraft:stone', title: { text: 'R', color: '#ff0000', bold: true }, description: 'd', frame: 'goal', background: 'minecraft:gui/advancements/backgrounds/stone', show_toast: true, announce_to_chat: false, hidden: false }, criteria: [{ name: 'c', trigger: 'tick' }], requirements: 'all', rewards: { experience: 5, function: 'my:fn' } },
		{ id: 2, kind: 'progress', name: 'Child', parent: 1, display: { icon: 'minecraft:bow', title: 'C', description: 'd', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false }, criteria: [{ name: 'a', trigger: 'consume_item', conditions: { item: { items: 'minecraft:apple' } } }, { name: 'b', trigger: 'tick' }], requirements: [['a', 'b']] },
		{ id: 3, kind: 'detector', name: 'Eat', criteria: [{ name: 'eat', trigger: 'consume_item' }], requirements: 'any' },
	],
	advancement_settings: { hide_vanilla: true },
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

const doc = (body: string) => 'version: 2\n' + body + '\n';
const cutscenes = (body = '') => doc('cutscenes:\n  - id: 1\n    name: a\n' + body);
const box = '{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }';
const json = JSON.stringify;
const rejects = (texts: string[], why: RegExp | typeof MapFileError = MapFileError) => {
	for (const text of texts) {
		expect(() => parseMap(text), text).toThrow(why);
	}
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
		expect(parseMap('version: 2\n')).toMatchObject({ version: 2, zones: [], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [] });
		expect(parseMap('version: 2\n').rigs).toBeUndefined();
	});

	it.each([
		['a YAML syntax error', 'version: 2\nzones:\n  - id: 1\n   name: x\n', /line 4/],
		['a schema error', doc('zones:\n  - id: 1\n    name: a\n    boxes:\n      - x1: "abc"\n        y1: 0\n        z1: 0\n        x2: 0\n        y2: 0\n        z2: 0'), /line 6/],
		['an unknown top-level key', 'version: 2\nfoo: 1\n', /line 2/],
	])('reports the line of %s', (_, text, line) => {
		expect(() => parseMap(text)).toThrow(MapFileError);
		expect(() => parseMap(text)).toThrow(line);
	});

	it('rejects an unknown version, v1 cutscene points and a point end without position', () => {
		expect(() => parseMap('version: 1\n')).toThrow(/expected "version: 2"/);
		rejects(['version: 3\n', cutscenes('    points: []\n'), 'version: 2\ncutscenes:\n  - { id: 1, name: a, end: { mode: point, x: 1 } }\n']);
	});

	it('validates zones', () => {
		const zone = (z: object) => doc('zones: ' + json([{ id: 1, name: 'z', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }], ...z }]));
		expect(parseMap(zone({})).zones[0]).toMatchObject({ detect: 'body', enabled: true });
		expect(parseMap(zone({ entities: { types: [] } })).zones[0].entities).toEqual({ types: [] });
		rejects([
			zone({ boxes: [] }),
			zone({ detect: 'head' }),
			zone({ boxes: [{ x1: 0.5, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }),
			zone({ entities: { types: ['cow'] } }),
			zone({ entities: { types: [], tag: 'a b]' } }),
			'version: 2\ntriggers: []\n',
			doc('zones: [{ id: 1, name: a, boxes: [' + box + '] }, { id: 1, name: b, boxes: [' + box + '] }]'),
		]);
	});

	it('validates flags and flows, a node per type', () => {
		const ev = { id: 1, type: 'zone.enter', x: 0, y: 0, with: { zone: 1 } };
		const cond = { id: 2, type: 'flag.test', x: 0, y: 0, with: { flag: 'k', op: 'eq', value: 0 } };
		const act = { id: 3, type: 'cutscene.play', x: 0, y: 0, with: { cutscene: 1 } };
		const file = (flow: object, flags: object[] = [{ name: 'k', scope: 'map' }]) =>
			doc('flags: ' + json(flags) + '\nflows: ' + json([{ id: 1, name: 'f', nodes: [ev, cond, act], links: [], ...flow }]));
		const flow = parseMap(file({ links: [{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }] })).flows![0];
		expect(flow.enabled).toBe(true);
		expect(flow.nodes[0].with).toEqual({ zone: 1, limit: 'each', cooldown: 0 });
		expect(flow.nodes[2].with).toEqual({ cutscene: 1, who: { kind: 'activator' } });
		expect(parseMap(file({ nodes: [cond] })).flows![0].nodes).toHaveLength(1);
		const bad = (nodes: object[], links: object[] = [], flags?: object[]) => file({ nodes, links }, flags);
		const key = { name: 'k', scope: 'map' };
		const cases: [string, RegExp | typeof MapFileError][] = [
			[bad([ev, { ...cond, with: { flag: 'k', op: 'eq', value: 0, extra: 1 } }]), MapFileError],
			[bad([ev, { ...ev, id: 4 }]), /at most one event/],
			[bad([ev, { ...cond, id: 1 }]), /unique/],
			[bad([ev, cond], [{ from: 1, to: 9 }]), /missing node/],
			[bad([ev, cond], [{ from: 2, to: 1, port: 'yes' }]), /into an event/],
			[bad([ev, cond], [{ from: 1, to: 2, port: 'yes' }]), /port/],
			[bad([ev, cond, act], [{ from: 2, to: 3 }]), /port/],
			[bad([ev, cond, act], [{ from: 2, port: 'yes', to: 3 }, { from: 3, to: 2 }]), /cycle/],
			[bad([{ ...act, with: { cutscene: 1, who: { kind: 'zone' } } }]), /zone target/],
			[bad([{ ...act, type: 'nope' }]), MapFileError],
			[bad([ev], [], [key, { name: 'k', scope: 'player' }]), /unique/],
			[bad([ev], [], [{ ...key, name: 'Bad Name' }]), /flag name/],
			[doc('flows: [{ id: 1, name: a, nodes: [], links: [], extra: 1 }]'), MapFileError],
			[doc('flows: [{ id: 1, name: a, nodes: [], links: [] }, { id: 1, name: b, nodes: [], links: [] }]'), /Flow ids/],
		];
		for (const [text, why] of cases) {
			rejects([text], why);
		}
	});

	it('validates sounds and their references', () => {
		const file = (sounds: object, extra = '') => doc('zones: [{ id: 1, name: t, boxes: [' + box + '] }]\nsounds: ' + json(sounds) + '\n' + extra);
		const music = { id: 1, path: 'music/a', kind: 'music', variants: [{ file: 'music/a' }] };
		const amb = { id: 2, path: 'amb/wind', kind: 'ambience', variants: [{ file: 'amb/wind' }] };
		const voice = { id: 3, path: 'voice/hi', kind: 'voice', text: 'Hi', variants: [{ file: 'voice/hi' }] };
		const ok = { events: [music, amb, voice], lists: [{ id: 4, name: 'l', tracks: ['music/a'] }], areas: [{ id: 1, zone: 1, music: 4, ambience: 2 }] };
		const line = (d: object) => 'cutscenes: [{ id: 1, name: c, dialogue: [' + json({ id: 1, t: 0, display: 'subtitle', ...d }) + '] }]\n';
		expect(parseMap(file(ok)).sounds.areas[0]).toEqual({ id: 1, zone: 1, music: 4, ambience: 2 });
		expect(parseMap(file(ok, line({ voice: 'voice/hi' }))).cutscenes[0].dialogue?.[0].voice).toBe('voice/hi');
		const variants = (...v: object[]) => file({ events: [{ ...music, variants: v }] });
		const cases: [string, RegExp | typeof MapFileError][] = [
			[file({ events: [music, { ...amb, id: 1 }] }), /unique/],
			[file({ events: [music, { ...amb, path: 'music/a' }] }), /unique/],
			[file({ events: [{ ...music, path: 'Music/A' }] }), /sound path/],
			[variants({}), /exactly one/],
			[variants({ file: 'a', event: 'minecraft:x' }), /exactly one/],
			[variants({ file: 'a', weight: 0 }), MapFileError],
			[file({ events: [{ ...music, replace: true }] }), /replace/],
			[file({ events: [{ ...music, text: 'x' }] }), /Only a voice/],
			[file({ events: [{ ...music, intro: 'music/b' }] }), /intro/],
			[file({ events: [music], lists: [{ id: 4, name: 'l', tracks: ['amb/wind'] }] }), /list names/],
			[file({ ...ok, areas: [{ id: 1, zone: 2 }] }), /missing zone/],
			[file({ ...ok, areas: [{ id: 1, zone: 1, music: 2 }] }), /missing music/],
			[file({ ...ok, areas: [{ id: 1, zone: 1, ambience: 1 }] }), /missing ambience/],
			[file({ ...ok, settings: { spawn_music: 9 } }), /spawn music/],
			[file(ok, line({ voice: 'voice/nobody' })), /missing voice/],
			[file(ok, line({ voice: 'voice/hi', text: 'x' })), /a voice, or a text/],
			[file(ok, line({ text: 'x' })), /a voice, or a text/],
		];
		for (const [text, why] of cases) {
			rejects([text], why);
		}
	});

	it('validates actor and event constraints', () => {
		const valid = parseMap(cutscenes('    actors: [{ id: 1, name: guard, entity: minecraft:villager }]\n    events: [{ id: 1, name: bell, t: 1, to: end, command: say hi }]\n')).cutscenes[0];
		expect(valid.actors[0]).toMatchObject({ data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [] });
		expect(valid.events[0]).toMatchObject({ to: 'end', command: 'say hi' });
		rejects([
			'    actors: [{ id: 1, name: a, entity: minecraft:player }]',
			'    actors: [{ id: 1, name: a, entity: minecraft:pig, data: bad }]',
			'    actors: [{ id: 1, name: a, entity: minecraft:pig, from: 2, to: 1 }]',
			'    events: [{ id: 1, name: a, t: 2, to: 1 }]',
			'    events: [{ id: 1, name: a, t: 0, command: /say hi }]',
			'    events: [{ id: 1, name: a, t: 0 }, { id: 1, name: b, t: 1 }]',
			'    camera: { keys: [{ t: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, transition: unknown }] }',
		].map((line) => cutscenes(line)));
	});

	it('round-trips actor states and loads actors without them', () => {
		const actor = (extra: string) => cutscenes('    actors:\n      - { id: 1, name: a, entity: minecraft:armor_stand' + extra + ' }\n');
		const states = [{ t: 2, data: '{Pose:{RightArm:[-90f,0f,0f]}}' }, { t: 0, data: '{equipment:{mainhand:{id:"minecraft:bell",count:1}}}' }];
		expect(parseMap(actor('')).cutscenes[0].actors[0].states).toBeUndefined();
		expect(parseMap(actor(', states: ' + json(states))).cutscenes[0].actors[0].states).toEqual(states);
		const bad = ['Pose:{}', '', '{Tags:["x"]}', '{Invisible:1b,Pos:[0d,0d,0d]}', '{"Rotation":[0f,0f]}', '{UUID:[I;1,2,3,4]}'].map((data) => actor(', states: ' + json([{ t: 1, data }])));
		rejects([...bad, actor(", states: [{ t: -1, data: '{}' }]")]);
	});

	it('validates an actor face and the speaking actor of a dialogue line', () => {
		const head = (face: object, entity = 'minecraft:item_display') => cutscenes('    actors:\n      - { id: 1, name: h, entity: ' + entity + ', face: ' + json(face) + ' }\n');
		const eyes = { open: 'my:eyes', closed: 'my:eyes_closed' };
		const lips = { closed: 'my:closed', open: 'my:open', wide: 'my:wide' };
		const face = parseMap(head({ keys: [{ t: 1, model: 'my:wide' }], blink: 4, eyes, lips })).cutscenes[0].actors[0].face;
		expect(face).toEqual({ keys: [{ t: 1, model: 'my:wide' }], blink: 4, eyes, lips });
		expect(parseMap(head({})).cutscenes[0].actors[0].face).toEqual({ keys: [], blink: 0 });
		rejects([head({ blink: 4 }), head({ lips }, 'minecraft:armor_stand'), head({ eyes: { ...eyes, part: 'head' } }), head({ keys: [{ t: 0, model: 'Bad Model' }] }), head({ lips: { closed: 'my:closed' } })]);
		const line = (actor: number) => head({ lips }) + '    dialogue: [{ id: 1, t: 0, actor: ' + actor + ', text: hi, duration: 1, display: chat }]\n';
		expect(parseMap(line(1)).cutscenes[0].dialogue?.[0].actor).toBe(1);
		rejects([line(2)], /missing actor/);
	});

	it('validates rigs and the rig, bones and face parts of an actor', () => {
		const parts = [
			{ id: 'body', block: 'minecraft:stone', pivot: [0, 0.8, 0], offset: [-0.4, 0, -0.25], scale: [0.8, 1.2, 0.5] },
			{ id: 'head', parent: 'body', item: 'minecraft:paper', model: 'my:head', pivot: [0, 2, 0] },
		];
		const file = (rigParts: object[], actor: object = {}) =>
			doc('rigs: ' + json([{ id: 1, name: 'Golem', parts: rigParts }]) + '\ncutscenes:\n  - id: 1\n    name: a\n    actors: ' + json([{ id: 1, name: 'g', entity: 'minecraft:item_display', rig: 1, ...actor }]));
		const bones = [{ t: 0, part: 'head', rx: -80, ry: 0, rz: 10, transition: 'ease_out' }];
		const map = parseMap(file(parts, { bones, face: { keys: [{ t: 1, part: 'head', model: 'my:head_open' }] } }));
		expect(map.rigs?.[0].parts).toEqual(parts);
		expect(map.cutscenes[0].actors[0].bones).toEqual(bones);
		const [body, head] = parts;
		rejects([
			file([{ ...body, item: 'minecraft:paper' }]),
			file([{ ...body, block: undefined }]),
			file([{ ...body, model: 'my:x' }]),
			file([body, { ...head, parent: 'arm' }]),
			file([body, { ...body }]),
			file([{ ...body, id: 'Body' }]),
			file([{ ...body, parent: 'head' }, head]),
			file([{ ...body, parent: 'body' }]),
			file(parts, { rig: 2 }),
			file(parts, { bones: [{ ...bones[0], part: 'arm' }] }),
			file(parts, { face: { keys: [{ t: 1, model: 'my:x' }] } }),
			file(parts, { face: { keys: [{ t: 1, part: 'body', model: 'my:x' }] } }),
		]);
		rejects([cutscenes('    actors: [{ id: 1, name: g, entity: minecraft:pig, bones: ' + json(bones) + ' }]\n')], /Bones need a rig/);
	});

	it('round-trips dialogue and loads files without it', () => {
		expect(parseMap(cutscenes()).cutscenes[0].dialogue).toBeUndefined();
		const lines = [{ id: 1, t: 1, speaker: 'Bob', text: 'a "b"', duration: 2, display: 'chat' }, { id: 2, t: 3, text: 'c', duration: 1, display: 'subtitle' }];
		const withLines = (...extra: object[]) => cutscenes('    dialogue: ' + json([lines[0], ...extra]) + '\n');
		expect(parseMap(cutscenes('    dialogue: ' + json(lines) + '\n')).cutscenes[0].dialogue).toEqual(lines);
		rejects([{ ...lines[1], display: 'toast' }, { ...lines[1], duration: -1 }, { ...lines[1], id: 1 }].map((bad) => withLines(bad)));
	});

	it('round-trips sounds, fills defaults and loads files without them', () => {
		const withSounds = (...sounds: object[]) => cutscenes('    sounds: ' + json(sounds) + '\n');
		expect(parseMap(cutscenes()).cutscenes[0].sounds).toBeUndefined();
		const sound = { id: 1, t: 1, sound: 'minecraft:block.bell.use', source: 'block', volume: 0.5, pitch: 2, at: 3 };
		expect(parseMap(withSounds(sound)).cutscenes[0].sounds).toEqual([sound]);
		expect(parseMap(cutscenes('    sounds: [{ id: 2, t: 0, sound: mypack:boom }]\n')).cutscenes[0].sounds).toEqual([{ id: 2, t: 0, sound: 'mypack:boom', source: 'master', volume: 1, pitch: 1, at: 'camera' }]);
		const changes = [{ source: 'loud' }, { pitch: 2.5 }, { pitch: 0.4 }, { sound: 'Bad Id' }, { at: 'nowhere' }];
		rejects([...changes.map((change) => ({ ...sound, id: 2, ...change })), { ...sound, id: 1 }].map((bad) => withSounds(sound, bad)));
	});

	it('validates advancements', () => {
		const disp = { icon: 'minecraft:stone', title: 't', description: 'd' };
		const crit = [{ name: 'c', trigger: 'tick' }];
		const p = (id: number, extra: object = {}) => ({ id, kind: 'progress', name: 'n', display: disp, criteria: crit, ...extra });
		const file = (advancements: object[]) => doc('advancements: ' + json(advancements));
		const ok = parseMap(file([p(1), p(2, { parent: 1 }), { id: 3, kind: 'detector', name: 'd', criteria: crit }])).advancements;
		expect(ok[0]).toMatchObject({ requirements: 'all', display: { frame: 'task', show_toast: true, hidden: false } });
		const over = (id: number, extra: object = {}) => p(id, { override: { id: 'minecraft:story/mine_stone', parent: 'minecraft:story/root', extra: { sends_telemetry_event: true } }, ...extra });
		expect(parseMap(file([over(1), p(2, { parent: 1 })])).advancements[0]).toMatchObject({ override: { id: 'minecraft:story/mine_stone', extra: { sends_telemetry_event: true } } });
		rejects([
			file([over(1), over(2)]),
			file([p(1), over(2, { parent: 1 })]),
			file([over(1, { display: { ...disp, background: 'minecraft:gui/advancements/backgrounds/stone' } })]),
			file([p(1, { override: { id: 'mypack:story/x' } })]),
		]);
		rejects([
			file([{ name: 'a', data: { criteria: {} } }]),
			file([p(1, { parent: 2 }), p(2, { parent: 1 })]),
			file([{ id: 1, kind: 'detector', name: 'd', criteria: crit, display: disp }]),
			file([p(1, { criteria: [...crit, ...crit] })]),
			file([p(1), p(2, { parent: 1, display: { ...disp, background: 'minecraft:gui/advancements/backgrounds/stone' } })]),
			file([p(1), p(1)]),
			file([p(1, { parent: 9 })]),
			file([p(1, { requirements: [['zzz']] })]),
		]);
	});
});
