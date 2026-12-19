import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixture as cutscenes } from '../../../../tests/boot/cutscene-fixture';
import { NODES } from '../flow/registry';
import type { FlowNode } from '../flow/registry';
import type { With } from '../flow/types';
import { parseMap, type MapData } from '../mapFile';
import { generate as advancements } from './advancement';
import { generate } from './flow';
import { generate as zones } from './zone';

const node = (id: number, type: string, w: With, y = 0): FlowNode => ({ id, type, x: 0, y, with: w });
const probe = (id: number, y: number, command: string) => node(id, 'raw.cmd', { commands: command }, y);
const event = (type: string, w: With, limit = 'each') => node(1, type, { ...w, limit, cooldown: 0 });
const flow = (id: number, name: string, nodes: FlowNode[], links: { from: number; to: number; port?: 'yes' | 'no' }[]) => ({ id, name, enabled: true, nodes, links });
const chain = (id: number, name: string, nodes: FlowNode[]) => flow(id, name, nodes, nodes.slice(1).map((_, i) => ({ from: i + 1, to: i + 2 })));
const counts = (id: number, type: string, w: With, counter: string) => chain(id, counter, [event(type, w), probe(2, 0, `scoreboard players add #${counter} MC_Calc 1`)]);
const calls = (id: number, name: string, rest: FlowNode[], limit?: string) => chain(id, name, [event('flow.called', {}, limit), ...rest]);

const box = (x1: number, x2: number) => ({ x1, y1: 70, z1: 200, x2, y2: 72, z2: 202 });

const fixture: MapData = {
	version: 2,
	cutscenes: cutscenes.cutscenes,
	zones: [
		{ id: 1, name: 'z1', detect: 'body', enabled: true, boxes: [box(200, 203), box(202, 206)] },
		{ id: 2, name: 'z2', detect: 'body', enabled: true, boxes: [{ x1: 220, y1: 70, z1: 220, x2: 223, y2: 72, z2: 222 }], entities: { types: ['minecraft:armor_stand'] } },
	],
	sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] },
	recipes: [],
	advancements: [{ id: 1, kind: 'detector', name: 'adv_boot', requirements: 'all', criteria: [{ name: 'never', trigger: 'impossible' }] }],
	flags: [{ name: 'f_a', scope: 'map', initial: 0 }, { name: 'f_p', scope: 'player', initial: 0 }],
	flows: [
		flow(1, 'branch', [
			event('flow.called', {}),
			node(2, 'flag.test', { flag: 'f_a', op: 'eq', value: 1 }),
			probe(3, 0, 'scoreboard players add #fl_yes MC_Calc 1'),
			probe(4, 10, 'scoreboard players add #fl_no MC_Calc 1'),
		], [{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 2, port: 'no', to: 4 }]),
		calls(2, 'once', [probe(2, 0, 'scoreboard players add #fl_once MC_Calc 1')], 'once_player'),
		calls(3, 'set', [node(2, 'flag.set', { flag: 'f_a', op: 'add', value: 3 }), node(3, 'flag.set', { flag: 'f_p', op: 'set', value: 7 }, 10)]),
		calls(4, 'wait', [node(2, 'control.wait', { ticks: 10 }), probe(3, 0, 'execute store result score @s MC_Calc run time query gametime')]),
		chain(5, 'changed', [event('flag.changed', { flag: 'f_a' }), probe(2, 0, 'scoreboard players add #fl_changed MC_Calc 1')]),
		chain(6, 'load', [event('map.load', {}), probe(2, 0, 'scoreboard players set #fl_loaded MC_Calc 1')]),
		counts(7, 'zone.enter', { zone: 1 }, 'z1_enter'),
		counts(8, 'zone.exit', { zone: 1 }, 'z1_exit'),
		counts(9, 'zone.entity_enter', { zone: 2 }, 'z2_ent_enter'),
		counts(10, 'zone.entity_exit', { zone: 2 }, 'z2_ent_exit'),
		counts(11, 'zone.occupied', { zone: 1 }, 'z1_occupied'),
		counts(12, 'zone.empty', { zone: 1 }, 'z1_empty'),
		counts(13, 'map.respawn', {}, 'fl_respawn'),
		counts(14, 'cutscene.event', { cutscene: 77, event: 1 }, 'fl_cut_event'),
		counts(15, 'advancement.done', { advancement: 1 }, 'fl_adv_done'),
	],
};

const bootDir = join(__dirname, '../../../../tests/boot/mapcraft-tests');
const bootFiles = (): Record<string, string> => ({ ...generate(fixture).datapack, ...zones(fixture).datapack, ...advancements(fixture).datapack });

const sample = parseMap(readFileSync(join(__dirname, '../../../../tests/sample-map/mapcraft.yaml'), 'utf8'));
const f = 'data/mapcraft-data/function/flow';
const t = 'data/mapcraft-data/tags/function/on';
const enter = { type: 'zone.enter', with: { zone: 1 } };
const cmd = (commands: string) => ({ type: 'raw.cmd', with: { commands } });

const compile = (nodes: object[], links: object[] = []) => generate(parseMap(JSON.stringify({
	version: 2,
	flags: [{ name: 'p', scope: 'player', initial: 3 }],
	zones: [{ id: 1, name: 'z', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }],
	advancements: [{ id: 5, kind: 'detector', name: 'd', criteria: [{ name: 'c', trigger: 'tick' }] }],
	flows: [{ id: 1, name: 'f', nodes: nodes.map((n, i) => ({ id: i + 1, x: 0, y: i, ...n })), links }],
}))).datapack;

const code = (s: string) => s.split('\n').filter((l) => !l.includes('MC_Trace')).join('\n');
const traces = (s: string) => s.split('\n').filter((l) => l.includes('MC_Trace'));

describe('flow generator', () => {
	const { datapack } = generate(sample);

	it('matches snapshot for a sample map that uses every node type', () => expect(datapack).toMatchSnapshot());

	it('compiles every type of the registry', () => {
		const used = new Set((sample.flows ?? []).flatMap((x) => x.nodes.map((n) => n.type)));
		expect(Object.keys(NODES).filter((n) => !used.has(n))).toEqual([]);
	});

	it.each([
		['zone/1/enter', ['mapcraft-data:flow/1/entry']],
		['zone/1/exit', []],
		['zone/4/entity_exit', ['mapcraft-data:flow/10/entry']],
		['cutscene/1/end', ['mapcraft-data:flow/11/entry']],
		['load', ['mapcraft-data:flow/6/entry', 'mapcraft-data:flow/9/entry']],
		['join', ['mapcraft-data:flow/7/entry']],
		['timer/60', ['mapcraft-data:flow/12/entry']],
		['flag/keys', ['mapcraft-data:flow/13/entry']],
		['flag/visited', []],
	])('lists the flows that listen to the tag %s', (tag, values) => {
		expect(datapack[`${t}/${tag}.json`]).toBe(`${JSON.stringify({ values })}\n`);
	});

	it('compiles the npc nodes', () => {
		const all = Object.entries(datapack).filter(([k]) => k.startsWith(`${f}/19/`)).map(([, v]) => v).join('\n');
		expect(all).toContain('tellraw @s [{text:"Mira the guard",color:"gold",bold:true},{text:" : ",color:"gray"},{text:"Welcome, \\"stranger\\"."}]');
		expect(all).toContain('scoreboard players set #hide2 MC_Npc 1');
		expect(all).toContain('data modify storage mapcraft:npc p2 set value {x:121.0d,y:64.0d,z:110.0d,rx:90.0f}');
		expect(all).toContain('tp @e[tag=mapcraft.npc.2] 121.0 64.0 110.0 90.0 0');
		expect(datapack[`${t}/npc/1/talk.json`]).toBe(`${JSON.stringify({ values: ['mapcraft-data:flow/19/entry'] })}\n`);
		expect(datapack[`${t}/npc/1/end.json`]).toBe(`${JSON.stringify({ values: ['mapcraft-data:flow/20/entry'] })}\n`);
		expect(datapack[`${t}/npc/2/end.json`]).toBe(`${JSON.stringify({ values: [] })}\n`);
	});

	it('writes no tag for an entity event of a zone that tracks no entity', () => {
		expect(datapack[`${t}/zone/3/entity_enter.json`]).toBeUndefined();
	});

	it('applies the starting values the author changed, player flags only where unset, and creates the objectives', () => {
		const load = datapack[`${f}/load.mcfunction`];
		expect(load).toContain('execute unless score #init9 MC_Flow matches 1 run scoreboard players set #off9 MC_Flow 1\nscoreboard players set #init9 MC_Flow 1\n');
		expect(load).toContain('execute unless score #init1 MC_Flow matches 0 run scoreboard players set #off1 MC_Flow 0\n');
		expect(load).toContain('scoreboard objectives add mc.w.1.7 dummy');
		expect(load).not.toContain('mc.w.12');
		expect(datapack[`${f}/join.mcfunction`]).toContain('tag @s remove mc.w.1.7');
		expect(datapack[`${f}/init.mcfunction`]).toBe('execute unless score @s mcf.visited = @s mcf.visited run scoreboard players set @s mcf.visited 0\n');
	});

	it('stores a condition before its branches run, in the order drawn', () => {
		const n = compile(
			[enter, { type: 'player.has_tag', with: { tag: 'a b]' } }, cmd('say b'), cmd('say a')],
			[{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 2, port: 'yes', to: 4 }],
		);
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe([
			'execute store success score #c1_2 MC_Flow if entity @s[tag=ab]',
			'execute if score #c1_2 MC_Flow matches 1 run function mapcraft-data:flow/1/n3',
			'execute if score #c1_2 MC_Flow matches 1 run function mapcraft-data:flow/1/n4',
			'',
		].join('\n'));
	});

	it('runs the outputs of a sequence in order in the same tick, a wait holding only its own branch', () => {
		const n = compile(
			[enter, { type: 'control.sequence', with: { outputs: 3 } }, { type: 'control.wait', with: { ticks: 10 } }, cmd('say after wait'), cmd('say two'), cmd('say three'), cmd('say one more')],
			[{ from: 1, to: 2 }, { from: 2, port: '3', to: 6 }, { from: 2, port: '1', to: 3 }, { from: 2, port: '2', to: 5 }, { from: 3, to: 4 }, { from: 2, port: '1', to: 7 }],
		);
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe([
			'function mapcraft-data:flow/1/n3',
			'function mapcraft-data:flow/1/n7',
			'function mapcraft-data:flow/1/n5',
			'function mapcraft-data:flow/1/n6',
			'',
		].join('\n'));
		expect(n[`${f}/1/n3.mcfunction`]).toContain('schedule function mapcraft-data:flow/1/n3_resume 10t append');
		expect(n[`${f}/1/n3_go.mcfunction`]).toContain('function mapcraft-data:flow/1/n4');
		expect(code(n[`${f}/1/n5.mcfunction`])).toBe('say two\n');
	});

	it('keeps the chain going when a node names something missing', () => {
		const n = compile(
			[enter, { type: 'cutscene.play', with: { cutscene: 8 } }, { type: 'flag.test', with: { flag: 'zz' } }, cmd('say ok')],
			[{ from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, port: 'no', to: 4 }],
		);
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe('# missing cutscene 8\nfunction mapcraft-data:flow/1/n3\n');
		expect(code(n[`${f}/1/n3.mcfunction`])).toBe('# missing flag zz\nscoreboard players set #c1_3 MC_Flow 0\nexecute if score #c1_3 MC_Flow matches 0 run function mapcraft-data:flow/1/n4\n');
	});

	it('compiles nothing for a flow without event', () => {
		expect(Object.keys(compile([cmd('say hi')])).filter((p) => p.startsWith(`${f}/1/`))).toEqual([]);
	});

	it.each([
		['once_player', 'zone.enter', 'tag @s add mc.f.1'],
		['once_player', 'map.load', 'scoreboard players set #once1 MC_Flow 1'],
		['cooldown', 'zone.enter', 'scoreboard players add @s mc.fc.1 30'],
		['cooldown', 'map.load', 'scoreboard players add #cd1 MC_Flow 30'],
	])('guards the limit %s of %s', (limit, type, line) => {
		const w = { ...(type === 'zone.enter' ? { zone: 1 } : {}), limit, cooldown: 1.5 };
		expect(compile([{ type, with: w }])[`${f}/1/entry.mcfunction`]).toContain(line);
	});

	it('traces the guards, the event, each node and the branch taken, behind one score test', () => {
		const n = compile(
			[{ type: 'zone.enter', with: { zone: 1, limit: 'once_player' } }, { type: 'player.has_tag', with: { tag: 'a' } }, { type: 'cutscene.play', with: { cutscene: 8 } }],
			[{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }],
		);
		const entry = traces(n[`${f}/1/entry.mcfunction`]);
		expect(entry.map((l) => /skipped: [^"]+|runs on [^"]+/.exec(l)?.[0])).toEqual(['skipped: flow disabled', 'skipped: already ran for this player (once per player)', 'runs on zone.enter']);
		expect(entry.every((l) => l.startsWith('execute if score #on MC_Trace matches 1 '))).toBe(true);
		expect(traces(n[`${f}/1/n2.mcfunction`])).toHaveLength(3);
		expect(traces(n[`${f}/1/n3.mcfunction`])[0]).toContain('missing cutscene 8');
		expect(n[`${f}/debug.mcfunction`]).toContain('on zone/1/enter');
	});

	it('escapes the text of a message and runs the commands of a node line by line', () => {
		const text = { where: 'chat', text: 'a "b" \\ c\nd', who: { kind: 'selector', selector: '@e[type=pig]' } };
		const n = compile([enter, { type: 'player.text', with: text }, cmd(' /say 1 \n\n say 2')], [{ from: 1, to: 2 }, { from: 1, to: 3 }]);
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe('execute as @e[type=pig] at @s run tellraw @s {text:"a \\"b\\" \\\\ c\\nd"}\n');
		expect(code(n[`${f}/1/n3.mcfunction`])).toBe('say 1\nsay 2\n');
	});

	it('matches the stubs of the boot tests (UPDATE_BOOT_STUBS=1 rewrites them)', () => {
		if (process.env.UPDATE_BOOT_STUBS) {
			for (const d of ['function/flow', 'function/zone', 'function/advancement', 'advancement', 'tags/function/on']) {
				rmSync(join(bootDir, 'data/mapcraft-data', d), { recursive: true, force: true });
			}
			for (const [path, text] of Object.entries(bootFiles())) {
				mkdirSync(dirname(join(bootDir, path)), { recursive: true });
				writeFileSync(join(bootDir, path), text);
			}
		}
		for (const [path, text] of Object.entries(bootFiles())) expect(readFileSync(join(bootDir, path), 'utf8'), path).toBe(text);
	});

	it('compiles the advancement nodes: has (whole or one criterion), set (grant, revoke, scopes, through who)', () => {
		const n = compile(
			[
				{ type: 'advancement.done', with: { advancement: 5 } },
				{ type: 'advancement.has', with: { advancement: 5 } },
				{ type: 'advancement.has', with: { advancement: 5, criterion: 'c' } },
				{ type: 'advancement.set', with: { advancement: 5 } },
				{ type: 'advancement.set', with: { advancement: 5, grant: false, scope: 'through', who: { kind: 'all' } } },
			],
			[{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 3, port: 'yes', to: 4 }, { from: 4, to: 5 }],
		);
		expect(n[`${t}/advancement/5/done.json`]).toBe('{"values":["mapcraft-data:flow/1/entry"]}\n');
		expect(code(n[`${f}/1/n2.mcfunction`])).toContain('execute store success score #c1_2 MC_Flow if entity @s[advancements={mapcraft-data:5=true}]\n');
		expect(code(n[`${f}/1/n3.mcfunction`])).toContain('execute store success score #c1_3 MC_Flow if entity @s[advancements={mapcraft-data:5={c=true}}]\n');
		expect(code(n[`${f}/1/n4.mcfunction`])).toBe('advancement grant @s only mapcraft-data:5\nfunction mapcraft-data:flow/1/n5\n');
		expect(code(n[`${f}/1/n5.mcfunction`])).toBe('execute as @a at @s run advancement revoke @s through mapcraft-data:5\n');
	});
});
