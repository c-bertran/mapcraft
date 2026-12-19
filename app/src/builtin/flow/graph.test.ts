import { describe, expect, it } from 'vitest';
import { parseMap } from '@/app/core/mapFile';
import type { MapData } from '@/app/core/mapFile';
import { fromGraph, linkProblem, menuItems, newFlow, newNode, portsOf, previewOf, setSequenceOutputs, toGraph, type Flow } from './graph';
import { zoneEvents, zoneUsers } from './uses';

const zone = { id: 3, name: 'gate', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }], detect: 'body' as const, enabled: true };
const node = (id: number, type: string, w: object, y = 0) => ({ id, type, x: 0, y, with: w as never });
const probe = (id: number, y: number, command: string) => node(id, 'raw.cmd', { commands: command }, y);
const called = node(1, 'flow.called', { limit: 'each', cooldown: 0 });
const map: MapData = {
	version: 2,
	cutscenes: [],
	zones: [zone],
	sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] },
	recipes: [],
	advancements: [],
	flags: [{ name: 'f_a', scope: 'map', initial: 0 }],
	flows: [
		{
			id: 1,
			name: 'branch',
			enabled: true,
			nodes: [
				called,
				node(2, 'flag.test', { flag: 'f_a', op: 'eq', value: 1 }),
				probe(3, 0, 'scoreboard players add #fl_yes MC_Calc 1'),
				probe(4, 10, 'scoreboard players add #fl_no MC_Calc 1'),
			],
			links: [{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 2, port: 'no', to: 4 }],
		},
		{
			id: 4,
			name: 'wait',
			enabled: true,
			nodes: [called, node(2, 'control.wait', { ticks: 10 }), probe(3, 0, 'say x')],
			links: [{ from: 1, to: 2 }, { from: 2, to: 3 }],
		},
		{
			id: 5,
			name: 'changed',
			enabled: true,
			nodes: [node(1, 'flag.changed', { flag: 'f_a', limit: 'each', cooldown: 0 }), probe(2, 0, 'say x')],
			links: [{ from: 1, to: 2 }],
		},
		{
			id: 6,
			name: 'load',
			enabled: true,
			nodes: [node(1, 'map.load', { limit: 'each', cooldown: 0 }), probe(2, 0, 'say x')],
			links: [{ from: 1, to: 2 }],
		},
	],
};
const flow = (id: number) => map.flows!.find((f) => f.id === id)!;

describe('graph <-> yaml', () => {
	it('round-trips positions and links, the port being the handle id', () => {
		const f = flow(1), g = toGraph(f);
		expect(g.edges.find((e) => e.source === '2' && e.target === '4')?.sourceHandle).toBe('no');
		expect(g.edges.find((e) => e.source === '1')?.sourceHandle).toBe('out');
		const moved = g.nodes.map((n) => n.id === '3' ? { ...n, position: { x: 10.4, y: 20 } } : n);
		const back = fromGraph(f, moved, g.edges);
		expect(back.links).toEqual(f.links);
		expect(back.nodes.find((n) => n.id === 3)).toMatchObject({ x: 10, y: 20, type: 'raw.cmd' });
		expect(back.nodes.find((n) => n.id === 1)).toEqual(f.nodes[0]);
	});
});

describe('linkProblem', () => {
	const f = flow(1);
	it('refuses what the schema would refuse', () => {
		expect(linkProblem(f, { from: 3, to: 1 })).toBe('into_event');
		expect(linkProblem(f, { from: 3, to: 2 })).toBe('cycle');
		expect(linkProblem(f, { from: 3, to: 3 })).toBe('cycle');
		expect(linkProblem(f, { from: 2, to: 3 })).toBe('port');
		expect(linkProblem(f, { from: 1, port: 'yes', to: 3 })).toBe('port');
		expect(linkProblem(f, { from: 2, port: 'yes', to: 3 })).toBe('duplicate');
		expect(linkProblem(f, { from: 2, port: 'yes', to: 9 })).toBe('missing');
	});
	it('allows a second link from the same port, and a join', () => {
		expect(linkProblem(f, { from: 2, port: 'yes', to: 4 })).toBeUndefined();
		expect(linkProblem(f, { from: 3, to: 4 })).toBeUndefined();
	});
});

describe('sequence', () => {
	const seq = (): Flow => ({
		id: 7, name: 'seq', enabled: true,
		nodes: [called, node(2, 'control.sequence', { outputs: 3 }), probe(3, 0, 'say a'), probe(4, 10, 'say b'), probe(5, 20, 'say c')],
		links: [{ from: 1, to: 2 }, { from: 2, port: '1', to: 3 }, { from: 2, port: '2', to: 4 }, { from: 2, port: '3', to: 5 }],
	});
	it('has one port per output, and takes links on those only', () => {
		const f = seq();
		expect(portsOf(f.nodes[1])).toEqual(['1', '2', '3']);
		expect(newNode(f, map, 'control.sequence', 0, 0)?.with).toEqual({ outputs: 2 });
		expect(linkProblem(f, { from: 2, port: '3', to: 3 })).toBeUndefined();
		expect(linkProblem(f, { from: 2, port: '4', to: 3 })).toBe('port');
		expect(linkProblem(f, { from: 2, to: 3 })).toBe('port');
		expect(linkProblem(f, { from: 2, port: 'yes', to: 3 })).toBe('port');
		expect(linkProblem(f, { from: 3, port: '1', to: 4 })).toBe('port');
		expect(toGraph(f).edges.find((e) => e.target === '4')?.sourceHandle).toBe('2');
	});
	it('adds an output without touching the links, and removes the links of a removed output', () => {
		const f = seq();
		setSequenceOutputs(f, 2, 4);
		expect(f.links).toHaveLength(4);
		setSequenceOutputs(f, 2, 2);
		expect(f.nodes[1].with.outputs).toBe(2);
		expect(f.links).toEqual([{ from: 1, to: 2 }, { from: 2, port: '1', to: 3 }, { from: 2, port: '2', to: 4 }]);
		expect(parseMap(JSON.stringify({ ...map, flows: [...map.flows!, f] }))).toBeDefined();
	});
});

describe('new nodes', () => {
	it('fills defaults, then the first thing the map has', () => {
		const f = flow(1);
		expect(newNode(f, map, 'zone.contains', 5, 6)).toMatchObject({ id: 5, x: 5, y: 6, with: { zone: 3 } });
		expect(newNode(f, map, 'flag.set', 0, 0)?.with).toEqual({ flag: 'f_a', op: 'set', value: 1 });
		expect(newNode(f, map, 'sound.say', 0, 0)).toBeUndefined();
	});
	it('targets everyone after an event without a player', () => {
		const load = flow(6);
		expect(newNode(load, map, 'player.give', 0, 0)?.with.who).toEqual({ kind: 'all' });
		expect(newNode(flow(1), map, 'player.give', 0, 0)?.with.who).toEqual({ kind: 'activator' });
	});
	it('creates a flow on a zone event that the schema accepts', () => {
		const made = newFlow(map, 'n', 'zone.enter', 3);
		expect(made.nodes[0]).toMatchObject({ id: 1, type: 'zone.enter', with: { zone: 3, limit: 'each', cooldown: 0 } });
		expect(parseMap(JSON.stringify({ ...map, flows: [...map.flows!, made] }))).toBeDefined();
		expect(newFlow(map, 'n').nodes).toEqual([]);
	});
});

describe('menuItems', () => {
	const why = (f: Flow, type: string, events = false) => menuItems(f, map, events).find((m) => m.type === type)?.disabled;
	it('disables what needs a player after an event without one', () => {
		expect(why(flow(6), 'zone.contains')).toBe('activator_missing');
		expect(why(flow(1), 'zone.contains')).toBeUndefined();
		expect(why(flow(6), 'random')).toBeUndefined();
	});
	it('offers events only from the palette, one per flow', () => {
		expect(menuItems(flow(1), map, false).some((m) => m.def.kind === 'event')).toBe(false);
		expect(why(flow(1), 'map.load', true)).toBe('one_event');
		expect(why({ ...flow(1), nodes: [] }, 'map.load', true)).toBeUndefined();
	});
	it('says which thing the map lacks', () => {
		expect(why(flow(1), 'sound.say')).toBe('lack_sound');
		expect(why(flow(1), 'sound.music')).toBe('lack_music');
	});
});

describe('previewOf', () => {
	it('gives the generated function of a node, the entry of an event, all files of a flow', () => {
		expect(previewOf(map, 1, 3)).toEqual([{ path: 'n3.mcfunction', text: expect.stringContaining('fl_yes') }]);
		expect(previewOf(map, 4, 2).map((p) => p.path)).toEqual(['n2.mcfunction', 'n2_go.mcfunction', 'n2_resume.mcfunction']);
		expect(previewOf(map, 5, 1).map((p) => p.path)).toEqual(['entry.mcfunction', 'tags/on/flag/f_a.json']);
		expect(previewOf(map, 1).map((p) => p.path)).toEqual(['entry.mcfunction', 'n2.mcfunction', 'n3.mcfunction', 'n4.mcfunction']);
	});
});

describe('uses', () => {
	const m: MapData = { ...map, flows: [...map.flows!, { id: 9, name: 'z', enabled: true, links: [{ from: 1, to: 2 }, { from: 2, to: 3 }], nodes: [
		{ id: 1, type: 'zone.exit', x: 0, y: 0, with: { zone: 3, limit: 'each', cooldown: 0 } },
		{ id: 2, type: 'zone.set', x: 0, y: 0, with: { zone: 3, enabled: false } },
		{ id: 3, type: 'player.give', x: 0, y: 0, with: { item: 'minecraft:stone', count: 1, who: { kind: 'zone', zone: 3 } } }] }] };
	it('finds the events and the users of a zone', () => {
		expect(zoneEvents(m, 3, 'zone.exit').map((u) => [u.flow.id, u.node.id])).toEqual([[9, 1]]);
		expect(zoneEvents(m, 3, 'zone.enter')).toEqual([]);
		expect(zoneUsers(m, 3).map((u) => [u.flow.id, u.node.id])).toEqual([[9, 2], [9, 3]]);
	});
});
