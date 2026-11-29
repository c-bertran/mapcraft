// Cutscene 77 of the boot tests (mapcraft-tests/data/mapcraft-data): run `node tests/boot/cutscene-fixture.ts` to rewrite it;
// app/src/core/gen/cutscene.test.ts fails while the files differ from the generator.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../../app/src/core/gen/cutscene.ts';
import type { MapData } from '../../app/src/core/mapFile.ts';

export const fixture: MapData = {
	version: 1, triggers: [], music: [], recipes: [], advancements: [],
	cutscenes: [{ id: 77, name: 'boot', description: '', smooth: false, end: { mode: 'origin' }, keys: [
		{ t: 0, x: 2.5, y: -59, z: 3.5, rx: 0, ry: 0, transition: 'linear' },
		{ t: 0.5, x: 12.5, y: -59, z: 3.5, rx: 90, ry: 0, transition: 'linear' },
	] }],
};
export const dir = join(dirname(fileURLToPath(import.meta.url)), 'mapcraft-tests');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	for (const [path, text] of Object.entries(generate(fixture).datapack)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
}
