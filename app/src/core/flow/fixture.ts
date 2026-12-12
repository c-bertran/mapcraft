import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../gen/flow.ts';
import { generate as zones } from '../gen/zone.ts';
import { generate as advancements } from '../gen/advancement.ts';
import { fixture as cutscenes } from '../../../../tests/boot/cutscene-fixture.ts';
import type { MapData } from '../mapFile.ts';
import type { FlowNode } from './registry.ts';
import type { With } from './types.ts';

const node = (id: number, type: string, w: With, y = 0): FlowNode => ({ id, type, x: 0, y, with: w });
const probe = (id: number, y: number, command: string) => node(id, 'raw.cmd', { commands: command }, y);
const event = (type: string, w: With, limit = 'each') => node(1, type, { ...w, limit, cooldown: 0 });
const flow = (id: number, name: string, nodes: FlowNode[], links: { from: number; to: number; port?: 'yes' | 'no' }[]) => ({ id, name, enabled: true, nodes, links });
const chain = (id: number, name: string, nodes: FlowNode[]) => flow(id, name, nodes, nodes.slice(1).map((_, i) => ({ from: i + 1, to: i + 2 })));
const counts = (id: number, type: string, w: With, counter: string) => chain(id, counter, [event(type, w), probe(2, 0, `scoreboard players add #${counter} MC_Calc 1`)]);
const calls = (id: number, name: string, rest: FlowNode[], limit?: string) => chain(id, name, [event('flow.called', {}, limit), ...rest]);

const box = (x1: number, x2: number) => ({ x1, y1: 70, z1: 200, x2, y2: 72, z2: 202 });

export const fixture: MapData = {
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

export const files = (): Record<string, string> => ({ ...generate(fixture).datapack, ...zones(fixture).datapack, ...advancements(fixture).datapack });
export const dir = join(dirname(fileURLToPath(import.meta.url)), '../../../../tests/boot/mapcraft-tests');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	for (const d of ['function/flow', 'function/zone', 'function/advancement', 'advancement', 'tags/function/on']) {
		rmSync(join(dir, 'data/mapcraft-data', d), { recursive: true, force: true });
	}
	for (const [path, text] of Object.entries(files())) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
}
