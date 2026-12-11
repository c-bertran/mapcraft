import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { files as fixtureFiles, dir as fixtureDir } from '../flow/fixture';
import { NODES } from '../flow/registry';
import { parseMap, type MapData } from '../mapFile';
import { generate } from './flow';

const sample = parseMap(readFileSync(join(__dirname, '../../../../tests/sample-map/mapcraft.yaml'), 'utf8'));
const f = 'data/mapcraft-data/function/flow';
const t = 'data/mapcraft-data/tags/function/on';
const make = (flow: object, nodes: object[], links: object[] = []): MapData => parseMap(JSON.stringify({
	version: 2, flags: [{ name: 'p', scope: 'player', initial: 3 }], zones: [{ id: 1, name: 'z', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }],
	advancements: [{ id: 5, kind: 'detector', name: 'd', criteria: [{ name: 'c', trigger: 'tick' }] }],
	flows: [{ id: 1, name: 'f', nodes: nodes.map((n, i) => ({ id: i + 1, x: 0, y: i, ...n })), links, ...flow }],
}));

// The compiled code without its debug trace lines (one test covers those)
const code = (s: string) => s.split('\n').filter((l) => !l.includes('MC_Trace')).join('\n');

describe('flow generator', () => {
	const { datapack } = generate(sample);
	it('matches snapshot for a sample map that uses every node type', () => expect(datapack).toMatchSnapshot());
	it('compiles every type of the registry', () => {
		const used = new Set((sample.flows ?? []).flatMap((x) => x.nodes.map((n) => n.type)));
		expect(Object.keys(NODES).filter((n) => !used.has(n))).toEqual([]);
	});
	it('writes every event tag, and lists the flows that listen', () => {
		expect(datapack[`${t}/zone/1/enter.json`]).toBe('{"values":["mapcraft-data:flow/1/entry"]}\n');
		expect(datapack[`${t}/zone/1/exit.json`]).toBe('{"values":[]}\n');
		expect(datapack[`${t}/zone/3/entity_enter.json`]).toBeUndefined();
		expect(datapack[`${t}/zone/4/entity_exit.json`]).toBe('{"values":["mapcraft-data:flow/10/entry"]}\n');
		expect(datapack[`${t}/cutscene/1/end.json`]).toBe('{"values":["mapcraft-data:flow/11/entry"]}\n');
		expect(datapack[`${t}/load.json`]).toBe('{"values":["mapcraft-data:flow/6/entry","mapcraft-data:flow/9/entry"]}\n');
		expect(datapack[`${t}/join.json`]).toBe('{"values":["mapcraft-data:flow/7/entry"]}\n');
		expect(datapack[`${t}/timer/60.json`]).toBe('{"values":["mapcraft-data:flow/12/entry"]}\n');
		expect(datapack[`${t}/flag/keys.json`]).toBe('{"values":["mapcraft-data:flow/13/entry"]}\n');
		expect(datapack[`${t}/flag/visited.json`]).toBe('{"values":[]}\n');
	});
	it('applies the starting values the author changed, player flags only where unset, and creates the objectives', () => {
		const load = datapack[`${f}/load.mcfunction`];
		expect(load).toContain('execute unless score #init9 MC_Flow matches 1 run scoreboard players set #off9 MC_Flow 1\nscoreboard players set #init9 MC_Flow 1\n');
		expect(load).toContain('execute unless score #init1 MC_Flow matches 0 run scoreboard players set #off1 MC_Flow 0\n');
		expect(load).toContain('scoreboard objectives add mc.w.1.7 dummy');
		expect(load).not.toContain('mc.w.12'); // a wait without activator has no deadline
		expect(datapack[`${f}/join.mcfunction`]).toContain('tag @s remove mc.w.1.7');
		expect(datapack[`${f}/init.mcfunction`]).toBe('execute unless score @s mcf.visited = @s mcf.visited run scoreboard players set @s mcf.visited 0\n');
	});
	it('stores a condition before its branches run, in the order drawn', () => {
		const n = generate(make({}, [{ type: 'zone.enter', with: { zone: 1 } }, { type: 'player.has_tag', with: { tag: 'a b]' } }, { type: 'raw.cmd', with: { commands: 'say b' } }, { type: 'raw.cmd', with: { commands: 'say a' } }],
			[{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 2, port: 'yes', to: 4 }])).datapack;
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe('execute store success score #c1_2 MC_Flow if entity @s[tag=ab]\nexecute if score #c1_2 MC_Flow matches 1 run function mapcraft-data:flow/1/n3\nexecute if score #c1_2 MC_Flow matches 1 run function mapcraft-data:flow/1/n4\n');
	});
	it('keeps the chain going when a node names something missing', () => {
		const n = generate(make({}, [{ type: 'zone.enter', with: { zone: 1 } }, { type: 'cutscene.play', with: { cutscene: 8 } }, { type: 'flag.test', with: { flag: 'zz' } }, { type: 'raw.cmd', with: { commands: 'say ok' } }],
			[{ from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, port: 'no', to: 4 }])).datapack;
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe('# missing cutscene 8\nfunction mapcraft-data:flow/1/n3\n');
		expect(code(n[`${f}/1/n3.mcfunction`])).toBe('# missing flag zz\nscoreboard players set #c1_3 MC_Flow 0\nexecute if score #c1_3 MC_Flow matches 0 run function mapcraft-data:flow/1/n4\n');
	});
	it('compiles nothing for a flow without event, and guards the limits', () => {
		expect(Object.keys(generate(make({}, [{ type: 'raw.cmd', with: { commands: 'say hi' } }])).datapack).filter((p) => p.startsWith(`${f}/1/`))).toEqual([]);
		const entry = (limit: string, type = 'zone.enter') => generate(make({}, [{ type, with: { ...(type === 'zone.enter' ? { zone: 1 } : {}), limit, cooldown: 1.5 } }])).datapack[`${f}/1/entry.mcfunction`];
		expect(entry('once_player')).toContain('tag @s add mc.f.1');
		expect(entry('once_player', 'map.load')).toContain('scoreboard players set #once1 MC_Flow 1');
		expect(entry('cooldown')).toContain('scoreboard players add @s mc.fc.1 30');
		expect(entry('cooldown', 'map.load')).toContain('scoreboard players add #cd1 MC_Flow 30');
	});
	it('traces the guards, the event, each node and the branch taken, behind one score test', () => {
		const n = generate(make({}, [{ type: 'zone.enter', with: { zone: 1, limit: 'once_player' } }, { type: 'player.has_tag', with: { tag: 'a' } }, { type: 'cutscene.play', with: { cutscene: 8 } }],
			[{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }])).datapack;
		const traced = (path: string) => n[`${f}/1/${path}`].split('\n').filter((l) => l.includes('MC_Trace'));
		expect(traced('entry.mcfunction').map((l) => /skipped: [^"]+|runs on [^"]+/.exec(l)?.[0])).toEqual(['skipped: flow disabled', 'skipped: already ran for this player (once per player)', 'runs on zone.enter']);
		expect(traced('entry.mcfunction').every((l) => l.startsWith('execute if score #on MC_Trace matches 1 '))).toBe(true);
		expect(traced('n2.mcfunction')).toHaveLength(3); // the node, then yes or no
		expect(traced('n3.mcfunction')[0]).toContain('missing cutscene 8');
		expect(n[`${f}/debug.mcfunction`]).toContain('on zone/1/enter');
	});
	it('escapes the text of a message and runs the commands of a node line by line', () => {
		const n = generate(make({}, [{ type: 'zone.enter', with: { zone: 1 } }, { type: 'player.text', with: { where: 'chat', text: 'a "b" \\ c\nd', who: { kind: 'selector', selector: '@e[type=pig]' } } }, { type: 'raw.cmd', with: { commands: ' /say 1 \n\n say 2' } }],
			[{ from: 1, to: 2 }, { from: 1, to: 3 }])).datapack;
		expect(code(n[`${f}/1/n2.mcfunction`])).toBe('execute as @e[type=pig] at @s run tellraw @s {text:"a \\"b\\" \\\\ c\\nd"}\n');
		expect(code(n[`${f}/1/n3.mcfunction`])).toBe('say 1\nsay 2\n');
	});
	it('matches the stubs of the boot tests (node app/src/core/flow/fixture.ts rewrites them)', () => {
		for (const [path, text] of Object.entries(fixtureFiles())) expect(readFileSync(join(fixtureDir, path), 'utf8'), path).toBe(text);
	});
	it('compiles the advancement nodes: has (whole or one criterion), set (grant, revoke, scopes, through who)', () => {
		const n = generate(make({}, [{ type: 'advancement.done', with: { advancement: 5 } }, { type: 'advancement.has', with: { advancement: 5 } }, { type: 'advancement.has', with: { advancement: 5, criterion: 'c' } },
			{ type: 'advancement.set', with: { advancement: 5 } }, { type: 'advancement.set', with: { advancement: 5, grant: false, scope: 'through', who: { kind: 'all' } } }],
		[{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 3, port: 'yes', to: 4 }, { from: 4, to: 5 }])).datapack;
		expect(n[`${t}/advancement/5/done.json`]).toBe('{"values":["mapcraft-data:flow/1/entry"]}\n');
		expect(code(n[`${f}/1/n2.mcfunction`])).toContain('execute store success score #c1_2 MC_Flow if entity @s[advancements={mapcraft-data:5=true}]\n');
		expect(code(n[`${f}/1/n3.mcfunction`])).toContain('execute store success score #c1_3 MC_Flow if entity @s[advancements={mapcraft-data:5={c=true}}]\n');
		expect(code(n[`${f}/1/n4.mcfunction`])).toBe('advancement grant @s only mapcraft-data:5\nfunction mapcraft-data:flow/1/n5\n');
		expect(code(n[`${f}/1/n5.mcfunction`])).toBe('execute as @a at @s run advancement revoke @s through mapcraft-data:5\n');
	});
});
