// Sounds of the boot tests (mapcraft-tests/data/mapcraft-data/function/sound): run `node tests/boot/sound-fixture.ts` to rewrite them;
// app/src/core/gen/sound.test.ts fails while the files differ from the generator.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../../app/src/core/gen/sound.ts';
import type { MapData } from '../../app/src/core/mapFile.ts';

const file = (path: string) => ({ file: path });
export const fixture: MapData = {
	version: 2, cutscenes: [], recipes: [], advancements: [],
	zones: [{ id: 1, name: 'area', boxes: [{ x1: 12, y1: -60, z1: 2, x2: 14, y2: -58, z2: 4 }], detect: 'body', enabled: true }],
	sounds: {
		settings: { mute_vanilla_music: false, spawn_music: 3 },
		events: [
			{ id: 1, path: 'm/a', kind: 'music', length: 0.1, variants: [file('m/a')] }, // 2 ticks, loops
			{ id: 2, path: 'm/b', kind: 'music', length: 0.05, loop: false, variants: [file('m/b')] }, // 1 tick
			{ id: 4, path: 'amb/wind', kind: 'ambience', length: 0.1, variants: [file('amb/wind')] },
			{ id: 7, path: 'v/a', kind: 'voice', text: 'A', length: 3, variants: [file('v/a')] }, // 60 ticks
			{ id: 8, path: 'v/b', kind: 'voice', speaker: 'B', text: 'Hello', length: 5, variants: [file('v/b')] }, // 100 ticks
			{ id: 9, path: 'v/c', kind: 'voice', text: 'C', variants: [file('v/c')] }, // no length
		],
		lists: [{ id: 3, name: 'ab', tracks: ['m/a', 'm/b'], loop: false }, { id: 5, name: 'aba', tracks: ['m/a', 'm/b', 'm/a'], loop: false }],
		areas: [{ id: 1, zone: 1, music: 1, ambience: 4, now: true }],
	},
};
export const dir = join(dirname(fileURLToPath(import.meta.url)), 'mapcraft-tests');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	rmSync(join(dir, 'data/mapcraft-data/function/sound'), { recursive: true, force: true });
	for (const [path, text] of Object.entries(generate(fixture).datapack)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
}
