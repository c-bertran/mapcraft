import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMap, type MapData } from '../mapFile';
import { NODES } from './registry';
import { problems } from './check';

const sample = parseMap(readFileSync(join(__dirname, '../../../../tests/sample-map/mapcraft.yaml'), 'utf8'));

const one = (nodes: { type: string; with: object }[], extra: object = {}, flow: object = {}): MapData => parseMap(JSON.stringify({
	version: 2,
	zones: [{ id: 1, name: 'z', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }] }, { id: 2, name: 'e', boxes: [{ x1: 5, y1: 0, z1: 0, x2: 6, y2: 1, z2: 1 }], entities: { types: [] } }],
	advancements: [{ id: 1, kind: 'progress', name: 'p', display: { icon: 'minecraft:stone', title: 'P', description: 'P' }, criteria: [{ name: 'c', trigger: 'tick' }] }, { id: 2, kind: 'detector', name: 'd', criteria: [{ name: 'e', trigger: 'tick' }] }],
	flags: [{ name: 'm', scope: 'map' }, { name: 'p', scope: 'player' }],
	flows: [{ id: 1, name: 'f', nodes: nodes.map((n, i) => ({ id: i + 1, x: 0, y: i, ...n })), links: nodes.slice(1).map((_, i) => ({ from: i + 1, to: i + 2, ...(NODES[nodes[i].type].kind === 'condition' ? { port: 'yes' } : {}) })), ...flow }],
	...extra,
}));
const codes = (map: MapData) => problems(map).map((p) => `${p.level}:${p.code}${p.node ? `@${p.node}` : ''}`);
const enter = { type: 'zone.enter', with: { zone: 1 } };
const timer = { type: 'map.timer', with: { seconds: 5 } };

describe('sequence links', () => {
	const flows = (links: object[], outputs = 2) => JSON.stringify({
		version: 2,
		flows: [{ id: 1, name: 'f', links, nodes: [
			{ id: 1, type: 'map.load', x: 0, y: 0 },
			{ id: 2, type: 'control.sequence', x: 0, y: 0, with: { outputs } },
			{ id: 3, type: 'raw.cmd', x: 0, y: 0, with: { commands: 'say x' } },
		] }],
	});
	it('accepts the ports 1 to its outputs', () => {
		expect(parseMap(flows([{ from: 1, to: 2 }, { from: 2, port: '1', to: 3 }, { from: 2, port: '2', to: 3 }])).flows![0].links).toHaveLength(3);
		expect(parseMap(flows([{ from: 2, port: '1', to: 3 }], 1)).flows).toHaveLength(1);
	});
	it.each([['3'], ['0'], ['01'], ['yes'], [undefined]])('refuses the port %s of a sequence with 2 outputs', (port) => {
		expect(() => parseMap(flows([{ from: 2, ...(port ? { port } : {}), to: 3 }]))).toThrow(/sequence/);
	});
	it('refuses a port on a plain node, and outputs out of 1..10', () => {
		expect(() => parseMap(flows([{ from: 1, port: '1', to: 3 }]))).toThrow(/port/);
		expect(() => parseMap(flows([], 0))).toThrow();
		expect(() => parseMap(flows([], 11))).toThrow();
		expect(() => parseMap(flows([], 1.5))).toThrow();
	});
	it('defaults to 2 outputs', () => {
		const text = flows([]).replace(',"with":{"outputs":2}', '');
		expect(parseMap(text).flows![0].nodes[1].with).toEqual({ outputs: 2 });
	});
});

describe('flow problems', () => {
	it('finds none in the sample map', () => expect(problems(sample)).toEqual([]));
	it('lists the catalogue the sample uses entirely', () => {
		const used = new Set((sample.flows ?? []).flatMap((f) => f.nodes.map((n) => n.type)));
		expect(Object.keys(NODES).filter((t) => !used.has(t))).toEqual([]);
	});
	it('reports a missing reference per kind', () => {
		expect(codes(one([enter, { type: 'cutscene.play', with: { cutscene: 9 } }, { type: 'sound.play', with: { sound: 'a/b' } }, { type: 'sound.music', with: { music: 5 } },
			{ type: 'flag.set', with: { flag: 'nope' } }, { type: 'flow.call', with: { flow: 7 } }, { type: 'zone.set', with: { zone: 8 } }, { type: 'player.tp', with: { who: { kind: 'zone', zone: 8 } } }])))
			.toEqual(['error:missing_cutscene@2', 'error:missing_sound@3', 'error:missing_music@4', 'error:missing_flag@5', 'error:missing_flow@6', 'error:missing_zone@7', 'error:missing_zone@8']);
		expect(codes(one([{ type: 'zone.enter', with: { zone: 4 } }]))).toEqual(['error:missing_zone@1']);
	});
	it('reports a deleted npc like a deleted zone', () => {
		expect(codes(one([{ type: 'npc.talk', with: { npc: 9 } }, { type: 'npc.hide', with: { npc: 8 } }]))).toEqual(['error:missing_npc@1', 'error:missing_npc@2']);
	});
	it('refuses a voice line that is not a voice', () => {
		const sounds = { settings: { mute_vanilla_music: false }, events: [{ id: 1, path: 'm/a', kind: 'music', variants: [{ file: 'm/a' }] }], lists: [], areas: [] };
		expect(codes(one([enter, { type: 'sound.say', with: { sound: 'm/a' } }], { sounds }))).toEqual(['error:missing_sound@2']);
		expect(codes(one([enter, { type: 'sound.play', with: { sound: 'm/a' } }], { sounds }))).toEqual([]);
	});
	it('asks for a player when the event has none, or an entity', () => {
		const acts = [{ type: 'player.tp', with: {} }, { type: 'player.has_tag', with: { tag: 't' } }, { type: 'flag.set', with: { flag: 'p' } }, { type: 'sound.stop', with: { who: { kind: 'all' } } }, { type: 'zone.contains', with: { zone: 1 } }];
		expect(codes(one([timer, ...acts]))).toEqual(['error:activator_missing@2', 'error:activator_missing@3', 'error:activator_missing@4', 'error:activator_missing@6']);
		expect(codes(one([{ type: 'zone.entity_enter', with: { zone: 2 } }, acts[0]]))).toEqual(['warning:zone_all_entities@1', 'error:activator_not_player@2']);
		expect(codes(one([{ type: 'flag.changed', with: { flag: 'p' } }, acts[0]]))).toEqual([]);
		expect(codes(one([{ type: 'flag.changed', with: { flag: 'm' } }, acts[0]]))).toEqual(['error:activator_missing@2']);
	});
	it('warns about a flow without event, an unreachable node, a disabled flow that is called', () => {
		expect(codes(one([{ type: 'raw.cmd', with: { commands: 'say hi' } }]))).toEqual(['warning:no_event']);
		expect(codes(one([enter, { type: 'raw.cmd', with: { commands: 'x' } }], {}, { links: [] }))).toEqual(['warning:unreachable@2']);
		const map = one([enter, { type: 'flow.call', with: { flow: 2 } }]);
		map.flows!.push({ id: 2, name: 'off', enabled: false, nodes: [], links: [] });
		expect(codes(map)).toEqual(['warning:disabled_called@2', 'warning:no_event']);
	});
	it('refuses entity events on a zone that tracks no entity', () => expect(codes(one([{ type: 'zone.entity_exit', with: { zone: 1 } }]))).toEqual(['error:zone_no_entities@1']));
	it('checks the advancement nodes: the advancement, its criterion, a detector read as a condition', () => {
		const done = { type: 'advancement.done', with: { advancement: 1 } };
		const has = (advancement: number, criterion: string) => ({ type: 'advancement.has', with: { advancement, criterion } });
		expect(codes(one([done, has(1, ''), has(1, 'c'), { type: 'advancement.set', with: { advancement: 2 } }]))).toEqual([]);
		expect(codes(one([{ type: 'advancement.done', with: { advancement: 9 } }, has(9, ''), has(1, 'zz'), { type: 'advancement.set', with: { advancement: 8 } }])))
			.toEqual(['error:missing_advancement@1', 'error:missing_advancement@2', 'error:missing_criterion@3', 'error:missing_advancement@4']);
		expect(codes(one([done, has(2, ''), has(2, 'e')]))).toEqual(['warning:advancement_has_detector@2', 'warning:advancement_has_detector@3']);
		expect(codes(one([timer, has(1, '')]))).toEqual(['error:activator_missing@2']);
	});
});
