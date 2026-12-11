// Flows and zones of the boot tests (mapcraft-tests/data/mapcraft-data/{function/flow,function/zone,function/advancement,advancement,tags/function/on}): run `node app/src/core/flow/fixture.ts`
// to rewrite them; gen/flow.test.ts fails while the files differ from the generators. The cases are in tests/boot/mapcraft-tests/data/t/function/case/{flow,zone}_*.mcfunction.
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
const called = (limit = 'each') => node(1, 'flow.called', { limit, cooldown: 0 });
// A flow that counts its event in #<counter> MC_Calc
const counts = (id: number, type: string, w: With, counter: string) => ({ id, name: counter, enabled: true, nodes: [node(1, type, { ...w, limit: 'each', cooldown: 0 }), probe(2, 0, `scoreboard players add #${counter} MC_Calc 1`)], links: [{ from: 1, to: 2 }] });

export const fixture: MapData = {
	version: 2, cutscenes: cutscenes.cutscenes,
	// Zone 1: two overlapping body boxes (x 200..203 and 202..206). Zone 2 tracks armor stands in x 220..223.
	zones: [
		{ id: 1, name: 'z1', detect: 'body', enabled: true, boxes: [{ x1: 200, y1: 70, z1: 200, x2: 203, y2: 72, z2: 202 }, { x1: 202, y1: 70, z1: 200, x2: 206, y2: 72, z2: 202 }] },
		{ id: 2, name: 'z2', detect: 'body', enabled: true, boxes: [{ x1: 220, y1: 70, z1: 220, x2: 223, y2: 72, z2: 222 }], entities: { types: ['minecraft:armor_stand'] } },
	], sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [],
	// Advancement 1: a detector nobody can earn; the boot case runs its done function by hand
	advancements: [{ id: 1, kind: 'detector', name: 'adv_boot', requirements: 'all', criteria: [{ name: 'never', trigger: 'impossible' }] }],
	flags: [{ name: 'f_a', scope: 'map', initial: 0 }, { name: 'f_p', scope: 'player', initial: 0 }],
	flows: [
		// 1: branch on a flag
		{ id: 1, name: 'branch', enabled: true, nodes: [called(), node(2, 'flag.test', { flag: 'f_a', op: 'eq', value: 1 }), probe(3, 0, 'scoreboard players add #fl_yes MC_Calc 1'), probe(4, 10, 'scoreboard players add #fl_no MC_Calc 1')],
			links: [{ from: 1, to: 2 }, { from: 2, port: 'yes', to: 3 }, { from: 2, port: 'no', to: 4 }] },
		// 2: once per player
		{ id: 2, name: 'once', enabled: true, nodes: [called('once_player'), probe(2, 0, 'scoreboard players add #fl_once MC_Calc 1')], links: [{ from: 1, to: 2 }] },
		// 3: set flags (a map flag, a player flag), flow 5 listens to the map flag
		{ id: 3, name: 'set', enabled: true, nodes: [called(), node(2, 'flag.set', { flag: 'f_a', op: 'add', value: 3 }, 0), node(3, 'flag.set', { flag: 'f_p', op: 'set', value: 7 }, 10)], links: [{ from: 1, to: 2 }, { from: 2, to: 3 }] },
		// 4: wait 10 ticks, then stamp the game time on the activator
		{ id: 4, name: 'wait', enabled: true, nodes: [called(), node(2, 'control.wait', { ticks: 10 }), probe(3, 0, 'execute store result score @s MC_Calc run time query gametime')], links: [{ from: 1, to: 2 }, { from: 2, to: 3 }] },
		{ id: 5, name: 'changed', enabled: true, nodes: [node(1, 'flag.changed', { flag: 'f_a', limit: 'each', cooldown: 0 }), probe(2, 0, 'scoreboard players add #fl_changed MC_Calc 1')], links: [{ from: 1, to: 2 }] },
		{ id: 6, name: 'load', enabled: true, nodes: [node(1, 'map.load', { limit: 'each', cooldown: 0 }), probe(2, 0, 'scoreboard players set #fl_loaded MC_Calc 1')], links: [{ from: 1, to: 2 }] },
		// 7..15: every zone event, the respawn, a cutscene event and an advancement, each counted (zone_events, flow_events, cutscene_each, adv_done)
		counts(7, 'zone.enter', { zone: 1 }, 'z1_enter'), counts(8, 'zone.exit', { zone: 1 }, 'z1_exit'),
		counts(9, 'zone.entity_enter', { zone: 2 }, 'z2_ent_enter'), counts(10, 'zone.entity_exit', { zone: 2 }, 'z2_ent_exit'),
		counts(11, 'zone.occupied', { zone: 1 }, 'z1_occupied'), counts(12, 'zone.empty', { zone: 1 }, 'z1_empty'),
		counts(13, 'map.respawn', {}, 'fl_respawn'), counts(14, 'cutscene.event', { cutscene: 77, event: 1 }, 'fl_cut_event'), counts(15, 'advancement.done', { advancement: 1 }, 'fl_adv_done'),
	],
};
/** Every file the generators write for the fixture: flows and their event tags, zones, advancements. */
export const files = (): Record<string, string> => ({ ...generate(fixture).datapack, ...zones(fixture).datapack, ...advancements(fixture).datapack });
export const dir = join(dirname(fileURLToPath(import.meta.url)), '../../../../tests/boot/mapcraft-tests');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	for (const d of ['function/flow', 'function/zone', 'function/advancement', 'advancement', 'tags/function/on']) rmSync(join(dir, 'data/mapcraft-data', d), { recursive: true, force: true });
	for (const [path, text] of Object.entries(files())) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
}
