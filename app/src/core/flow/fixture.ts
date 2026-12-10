// Flows of the boot tests (mapcraft-tests/data/mapcraft-data/{function/flow,tags}): run `node app/src/core/flow/fixture.ts` to rewrite them;
// gen/flow.test.ts fails while the files differ from the generator. The cases are in tests/boot/mapcraft-tests/data/t/function/case/flow_*.mcfunction.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../gen/flow.ts';
import { fixture as cutscenes } from '../../../../tests/boot/cutscene-fixture.ts';
import type { MapData } from '../mapFile.ts';
import type { FlowNode } from './registry.ts';
import type { With } from './types.ts';

const node = (id: number, type: string, w: With, y = 0): FlowNode => ({ id, type, x: 0, y, with: w });
const probe = (id: number, y: number, command: string) => node(id, 'raw.cmd', { commands: command }, y);
const called = (limit = 'each') => node(1, 'flow.called', { limit, cooldown: 0 });

export const fixture: MapData = {
	version: 2, zones: [], cutscenes: cutscenes.cutscenes, sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }, recipes: [], advancements: [],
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
	],
};
export const dir = join(dirname(fileURLToPath(import.meta.url)), '../../../../tests/boot/mapcraft-tests');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	rmSync(join(dir, 'data/mapcraft-data/function/flow'), { recursive: true, force: true });
	for (const [path, text] of Object.entries(generate(fixture).datapack)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
}
