// Cutscene 77 of the boot tests (mapcraft-tests/data/mapcraft-data): run `node tests/boot/cutscene-fixture.ts` to rewrite it;
// app/src/core/gen/cutscene.test.ts fails while the files differ from the generator.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../../app/src/core/gen/cutscene.ts';
import type { MapData } from '../../app/src/core/mapFile.ts';

export const fixture: MapData = {
	version: 1, triggers: [], music: [], recipes: [], advancements: [],
	cutscenes: [{ id: 77, name: 'boot', description: '', end: { mode: 'origin' }, camera: { smooth: false, keys: [
		{ t: 0, x: 2.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear', cut: false },
		{ t: 0.25, x: 7.5, y: -59, z: 3.5, rx: 45, ry: 0, transition: 'linear', cut: true },
		{ t: 0.5, x: 12.5, y: -59, z: 3.5, rx: 90, ry: 0, transition: 'linear', cut: false },
	] }, actors: [{ id: 1, name: 'actor', entity: 'minecraft:item_display', data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [
		{ t: 0, x: 3.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear' },
		{ t: 0.4, x: 7.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear' },
	] }, { id: 2, name: 'short', entity: 'minecraft:item_display', data: '', ai: false, silent: true, invulnerable: true, gravity: true, to: 0.2, keys: [
		{ t: 0, x: 4.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear' },
	] }, { id: 3, name: 'pose', entity: 'minecraft:armor_stand', data: '{ShowArms:1b}', ai: false, silent: true, invulnerable: true, gravity: true, keys: [
		{ t: 0, x: 5.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear' },
	], states: [{ t: 0.1, data: '{Pose:{RightArm:[-90f,0f,0f]}}' }] }, { id: 4, name: 'face', entity: 'minecraft:item_display', data: '{item:{id:"minecraft:paper",count:1}}', ai: false, silent: true, invulnerable: true, gravity: true, keys: [
			{ t: 0, x: 6.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear' },
		], face: { keys: [{ t: 0.15, model: 'mapcraft:test/face_open' }], blink: 0 } }], start: {}, during: {}, end_hook: {}, events: [
		{ id: 1, name: 'once', t: 0.1, command: 'scoreboard players add #once MC_CutsceneTick 1' },
		{ id: 2, name: 'span', t: 0.1, to: 0.3, command: 'scoreboard players add #span MC_CutsceneTick 1' },
	] }],
};
export const dir = join(dirname(fileURLToPath(import.meta.url)), 'mapcraft-tests');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	for (const [path, text] of Object.entries(generate(fixture).datapack)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
}
