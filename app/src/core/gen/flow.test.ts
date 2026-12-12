import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { files as fixtureFiles, dir as fixtureDir } from '../flow/fixture';
import { NODES } from '../flow/registry';
import { parseMap } from '../mapFile';
import { generate } from './flow';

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

	it('matches the stubs of the boot tests (node app/src/core/flow/fixture.ts rewrites them)', () => {
		for (const [path, text] of Object.entries(fixtureFiles())) expect(readFileSync(join(fixtureDir, path), 'utf8'), path).toBe(text);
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
