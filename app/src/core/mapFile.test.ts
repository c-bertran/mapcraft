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
	});

	it('reports the line of a YAML syntax error', () => {
		const text = 'version: 2\nzones:\n  - id: 1\n   name: x\n';
		expect(() => parseMap(text)).toThrow(MapFileError);
		expect(() => parseMap(text)).toThrow(/line 4/);
	});

	it('rejects an unknown version', () => {
		expect(() => parseMap('version: 1\n')).toThrow(/expected "version: 2"/);
		expect(() => parseMap('version: 3\n')).toThrow(/version/);
	});

	it('names the line of a schema error', () => {
		const text = [
			'version: 2', 'zones:', '  - id: 1', '    name: a', '    boxes:',
			'      - x1: "abc"', '        y1: 0', '        z1: 0', '        x2: 0', '        y2: 0', '        z2: 0',
		].join('\n');
		expect(() => parseMap(text)).toThrow(/line 6/);
	});

	it('validates zones', () => {
		const zone = (z: object) => `version: 2\nzones: ${JSON.stringify([{ id: 1, name: 'z', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }], ...z }])}\n`;
		expect(parseMap(zone({})).zones[0]).toMatchObject({ detect: 'body', enabled: true });
		expect(parseMap(zone({ entities: { types: [] } })).zones[0].entities).toEqual({ types: [] });
		for (const bad of [zone({ boxes: [] }), zone({ detect: 'head' }), zone({ boxes: [{ x1: 0.5, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }),
			zone({ entities: { types: ['cow'] } }), zone({ entities: { types: [], tag: 'a b]' } }), 'version: 2\ntriggers: []\n',
			`version: 2\nzones: [{ id: 1, name: a, boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }, { id: 1, name: b, boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }]\n`,
		]) expect(() => parseMap(bad), bad).toThrow(MapFileError);
	});

	it('validates flags and flows, a node per type', () => {
		const ev = { id: 1, type: 'zone.enter', x: 0, y: 0, with: { zone: 1 } };
		const cond = { id: 2, type: 'flag.test', x: 0, y: 0, with: { flag: 'k', op: 'eq', value: 0 } };
		const act = { id: 3, type: 'cutscene.play', x: 0, y: 0, with: { cutscene: 1 } };
		const file = (flow: object, flags: object[] = [{ name: 'k', scope: 'map' }]) => `version: 2\nflags: ${JSON.stringify(flags)}\nflows: ${JSON.stringify([{ id: 1, name: 'f', nodes: [ev, cond, act], links: [], ...flow }])}\n`;
		const flow = parseMap(file({ links: [{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }] })).flows![0];
		expect(flow.enabled).toBe(true);
		expect(flow.nodes[0].with).toEqual({ zone: 1, limit: 'each', cooldown: 0 });
		expect(flow.nodes[2].with).toEqual({ cutscene: 1, who: { kind: 'activator' } });
		expect(parseMap(file({ nodes: [cond] })).flows![0].nodes).toHaveLength(1); // no event while editing
		const bad = (nodes: object[], links: object[] = [], flags?: object[]) => file({ nodes, links }, flags);
		for (const [text, why] of [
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
			[bad([ev], [], [{ name: 'k', scope: 'map' }, { name: 'k', scope: 'player' }]), /unique/],
			[bad([ev], [], [{ name: 'Bad Name', scope: 'map' }]), /flag name/],
			['version: 2\nflows: [{ id: 1, name: a, nodes: [], links: [], extra: 1 }]\n', MapFileError],
		] as const) expect(() => parseMap(text), text).toThrow(why);
		expect(() => parseMap(`version: 2\nflows: [{ id: 1, name: a, nodes: [], links: [] }, { id: 1, name: b, nodes: [], links: [] }]\n`)).toThrow(/Flow ids/);
	});

	it('rejects v1 cutscene points instead of migrating them', () => {
		expect(() => parseMap('version: 2\ncutscenes:\n  - id: 1\n    name: a\n    points: []\n')).toThrow(MapFileError);
	});

	it('validates sounds and their references', () => {
		const file = (sounds: object, extra = '') => `version: 2\nzones: [{ id: 1, name: t, boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }]\nsounds: ${JSON.stringify(sounds)}\n${extra}`;
		const music = { id: 1, path: 'music/a', kind: 'music', variants: [{ file: 'music/a' }] };
		const amb = { id: 2, path: 'amb/wind', kind: 'ambience', variants: [{ file: 'amb/wind' }] };
		const voice = { id: 3, path: 'voice/hi', kind: 'voice', text: 'Hi', variants: [{ file: 'voice/hi' }] };
		const ok = { events: [music, amb, voice], lists: [{ id: 4, name: 'l', tracks: ['music/a'] }], areas: [{ id: 1, zone: 1, music: 4, ambience: 2 }] };
		expect(parseMap(file(ok)).sounds.areas[0]).toEqual({ id: 1, zone: 1, music: 4, ambience: 2 });
		const line = (d: object) => `cutscenes: [{ id: 1, name: c, dialogue: [${JSON.stringify({ id: 1, t: 0, display: 'subtitle', ...d })}] }]\n`;
		expect(parseMap(file(ok, line({ voice: 'voice/hi' }))).cutscenes[0].dialogue?.[0].voice).toBe('voice/hi');
		for (const [bad, why] of [
			[file({ events: [music, { ...amb, id: 1 }] }), /unique/],
			[file({ events: [music, { ...amb, path: 'music/a' }] }), /unique/],
			[file({ events: [{ ...music, path: 'Music/A' }] }), /sound path/],
			[file({ events: [{ ...music, variants: [{}] }] }), /exactly one/],
			[file({ events: [{ ...music, variants: [{ file: 'a', event: 'minecraft:x' }] }] }), /exactly one/],
			[file({ events: [{ ...music, variants: [{ file: 'a', weight: 0 }] }] }), MapFileError],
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
		] as const) expect(() => parseMap(bad), bad).toThrow(why);
	});

	it('validates actor and event constraints', () => {
		const prefix = 'version: 2\ncutscenes:\n  - id: 1\n    name: a\n';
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
		const prefix = 'version: 2\ncutscenes:\n  - id: 1\n    name: a\n    actors:\n      - { id: 1, name: a, entity: minecraft:armor_stand';
		expect(parseMap(`${prefix} }\n`).cutscenes[0].actors[0].states).toBeUndefined();
		const states = [{ t: 2, data: '{Pose:{RightArm:[-90f,0f,0f]}}' }, { t: 0, data: '{equipment:{mainhand:{id:"minecraft:bell",count:1}}}' }];
		expect(parseMap(`${prefix}, states: ${JSON.stringify(states)} }\n`).cutscenes[0].actors[0].states).toEqual(states);
		for (const data of ['Pose:{}', '', '{Tags:["x"]}', '{Invisible:1b,Pos:[0d,0d,0d]}', '{"Rotation":[0f,0f]}', '{UUID:[I;1,2,3,4]}']) {
			expect(() => parseMap(`${prefix}, states: ${JSON.stringify([{ t: 1, data }])} }\n`)).toThrow(MapFileError);
		}
		expect(() => parseMap(`${prefix}, states: [{ t: -1, data: '{}' }] }\n`)).toThrow(MapFileError);
	});

	it('validates an actor face and the speaking actor of a dialogue line', () => {
		const prefix = 'version: 2\ncutscenes:\n  - id: 1\n    name: a\n    actors:\n';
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
		const file = (rigParts: object[], actor: object = {}) => `version: 2\nrigs: ${JSON.stringify([{ id: 1, name: 'Golem', parts: rigParts }])}\ncutscenes:\n  - id: 1\n    name: a\n    actors: ${JSON.stringify([{ id: 1, name: 'g', entity: 'minecraft:item_display', rig: 1, ...actor }])}\n`;
		const bones = [{ t: 0, part: 'head', rx: -80, ry: 0, rz: 10, transition: 'ease_out' }];
		const map = parseMap(file(parts, { bones, face: { keys: [{ t: 1, part: 'head', model: 'my:head_open' }] } }));
		expect(map.rigs?.[0].parts).toEqual(parts);
		expect(map.cutscenes[0].actors[0].bones).toEqual(bones);
		expect(parseMap('version: 2\n').rigs).toBeUndefined();
		for (const bad of [
			file([{ ...parts[0], item: 'minecraft:paper' }]), file([{ ...parts[0], block: undefined }]), file([{ ...parts[0], model: 'my:x' }]),
			file([parts[0], { ...parts[1], parent: 'arm' }]), file([parts[0], { ...parts[0] }]), file([{ ...parts[0], id: 'Body' }]),
			file([{ ...parts[0], parent: 'head' }, parts[1]]), file([{ ...parts[0], parent: 'body' }]),
			file(parts, { rig: 2 }), file(parts, { bones: [{ ...bones[0], part: 'arm' }] }),
			file(parts, { face: { keys: [{ t: 1, model: 'my:x' }] } }), file(parts, { face: { keys: [{ t: 1, part: 'body', model: 'my:x' }] } }),
		]) expect(() => parseMap(bad)).toThrow(MapFileError);
		expect(() => parseMap(`version: 2\ncutscenes:\n  - id: 1\n    name: a\n    actors: [{ id: 1, name: g, entity: minecraft:pig, bones: ${JSON.stringify(bones)} }]\n`)).toThrow(/Bones need a rig/);
	});

	it('round-trips dialogue and loads files without it', () => {
		const prefix = 'version: 2\ncutscenes:\n  - id: 1\n    name: a\n';
		expect(parseMap(prefix).cutscenes[0].dialogue).toBeUndefined();
		const lines = [{ id: 1, t: 1, speaker: 'Bob', text: 'a "b"', duration: 2, display: 'chat' }, { id: 2, t: 3, text: 'c', duration: 1, display: 'subtitle' }];
		expect(parseMap(`${prefix}    dialogue: ${JSON.stringify(lines)}\n`).cutscenes[0].dialogue).toEqual(lines);
		for (const bad of [{ ...lines[1], display: 'toast' }, { ...lines[1], duration: -1 }, { ...lines[1], id: 1 }]) expect(() => parseMap(`${prefix}    dialogue: ${JSON.stringify([lines[0], bad])}\n`)).toThrow(MapFileError);
	});

	it('round-trips sounds, fills defaults and loads files without them', () => {
		const prefix = 'version: 2\ncutscenes:\n  - id: 1\n    name: a\n';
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
		expect(() => parseMap('version: 2\ncutscenes:\n  - { id: 1, name: a, end: { mode: point, x: 1 } }\n')).toThrow(MapFileError);
	});

	it('rejects unknown top-level keys with their line', () => {
		expect(() => parseMap('version: 2\nfoo: 1\n')).toThrow(/line 2/);
	});

	it('validates advancements', () => {
		const disp = { icon: 'minecraft:stone', title: 't', description: 'd' };
		const crit = [{ name: 'c', trigger: 'tick' }];
		const p = (id: number, extra: object = {}) => ({ id, kind: 'progress', name: 'n', display: disp, criteria: crit, ...extra });
		const file = (advancements: object[]) => `version: 2\nadvancements: ${JSON.stringify(advancements)}\n`;
		const ok = parseMap(file([p(1), p(2, { parent: 1 }), { id: 3, kind: 'detector', name: 'd', criteria: crit }])).advancements;
		expect(ok[0]).toMatchObject({ requirements: 'all', display: { frame: 'task', show_toast: true, hidden: false } });
		for (const bad of [
			file([{ name: 'a', data: { criteria: {} } }]), // the old shape
			file([p(1, { parent: 2 }), p(2, { parent: 1 })]), // cycle
			file([{ id: 1, kind: 'detector', name: 'd', criteria: crit, display: disp }]),
			file([p(1, { criteria: [...crit, ...crit] })]),
			file([p(1), p(2, { parent: 1, display: { ...disp, background: 'minecraft:gui/advancements/backgrounds/stone' } })]),
			file([p(1), p(1)]),
			file([p(1, { parent: 9 })]),
			file([p(1, { requirements: [['zzz']] })]),
		]) expect(() => parseMap(bad)).toThrow(MapFileError);
	});
});
