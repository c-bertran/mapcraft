// Times the cutscene world pipeline on a real world and client jar: `node scripts/bench-world.ts`.
// Area: 256 × 256 columns around cutscene 1 of saves/mapcraft_v2_test.
// Baseline with deepslate (eccbd96, same machine): surface parse 4953 ms, 58 PNG reads 2382 ms,
// block parse 7035 ms, Structure build 11579 ms (1.16 M blocks), before any meshing.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMap } from '../app/src/core/mapFile.ts';
import { bakeResources, bakeTextures } from '../app/src/core/world/baker.ts';
import { chunkBounds, Scene } from '../app/src/core/world/scene.ts';
import { indexZip } from '../app/src/core/world/zip.ts';
import { LATEST_VERSION } from '../app/src/core/versions.ts';

const game = join(process.env.APPDATA!, '.minecraft');
const world = join(game, 'saves/mapcraft_v2_test');
const version = process.env.MC_VERSION ?? LATEST_VERSION; // the client jar of this version must be installed
const scene1 = parseMap(readFileSync(join(world, 'mapcraft.yaml'), 'utf8')).cutscenes.find((s) => s.id === 1)!;
const keys = [...scene1.camera.keys, ...scene1.actors.flatMap((a) => a.keys)];
const center = (axis: 'x' | 'z') => Math.floor((Math.min(...keys.map((k) => k[axis])) + Math.max(...keys.map((k) => k[axis]))) / 2);
const x0 = center('x') - 128, z0 = center('z') - 128, area = { x0, z0, x1: x0 + 255, z1: z0 + 255 };
const chunks: number[][] = [];
for (let cz = z0 >> 4; cz <= area.z1 >> 4; cz++) for (let cx = x0 >> 4; cx <= area.x1 >> 4; cx++) chunks.push([cx, cz]);

function time<T>(label: string, task: () => T): T {
	const start = performance.now(), result = task();
	console.log(label.padEnd(28), (performance.now() - start).toFixed(1).padStart(8), 'ms');
	return result;
}
const jarBytes = time('read client jar', () => readFileSync(join(game, 'versions', version, version + '.jar')));
const jar = time('index jar', () => indexZip(jarBytes));
const { textures } = time('decode block textures', () => bakeTextures(jar));
const baked = time('bake models', () => bakeResources(jar, textures));
const scene = new Scene(baked);
time('read regions', () => {
	for (let rz = z0 >> 9; rz <= area.z1 >> 9; rz++) for (let rx = x0 >> 9; rx <= area.x1 >> 9; rx++) {
		const file = `r.${rx}.${rz}.mca`;
		const path = [join(world, 'dimensions/minecraft/overworld/region', file), join(world, 'region', file)].find(existsSync);
		scene.setRegion(`${rx},${rz}`, path ?? '', path ? readFileSync(path) : new Uint8Array());
	}
});
time('scan chunks', () => scene.load(chunks));
time('relief (cold, bmp)', () => scene.reliefBmp(chunkBounds(chunks)));
time('relief (warm, bmp)', () => scene.reliefBmp(chunkBounds(chunks)));
const [low, y1] = scene.heights(chunks)!, y0 = low - 8;
const list = time('list sections', () => scene.sections(chunks, y0, y1, keys.map((k) => [k.x, k.z])));
let vertices = 0, quads = 0, slowest = 0;
time(`mesh ${list.length} sections`, () => {
	for (const [sx, sy, sz] of list) {
		const start = performance.now(), m = scene.mesh(sx, sy, sz);
		slowest = Math.max(slowest, performance.now() - start);
		if (m) { vertices += m.vertices.length / 8; quads += m.quads; }
	}
});
time('mesh (warm cache)', () => { for (const [sx, sy, sz] of list) scene.mesh(sx, sy, sz); });
scene.meshes.clear();
time('mesh again (models baked)', () => { for (const [sx, sy, sz] of list) scene.mesh(sx, sy, sz); });
console.log({ y0, y1, sections: list.length, quads, vertices, slowestSectionMs: +slowest.toFixed(2),
	gpuMB: +(vertices * 16 / 2 ** 20).toFixed(1) });
