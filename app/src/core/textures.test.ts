import { describe, expect, it } from 'vitest';
import { zipSync, strToU8, strFromU8 } from 'fflate';
import { indexZip } from './world/zip';
import { textureOf } from './textures';

const j = (o: unknown) => strToU8(JSON.stringify(o));
const png = (n: number) => new Uint8Array([137, 80, 78, 71, n]);
const index = indexZip(zipSync({
  'assets/minecraft/items/stick.json': j({ model: { type: 'minecraft:model', model: 'minecraft:item/stick' } }),
  'assets/minecraft/models/item/stick.json': j({ parent: 'minecraft:item/generated', textures: { layer0: 'minecraft:item/stick' } }),
  'assets/minecraft/textures/item/stick.png': png(1),
  'assets/minecraft/items/bow.json': j({ model: { type: 'minecraft:select', property: 'x', cases: [], fallback: { type: 'minecraft:model', model: 'minecraft:item/bow' } } }),
  'assets/minecraft/models/item/bow.json': j({ textures: { layer0: 'item/bow' } }),
  'assets/minecraft/textures/item/bow.png': png(2),
  'assets/minecraft/items/stone.json': j({ model: { type: 'minecraft:model', model: 'minecraft:block/stone' } }),
  'assets/minecraft/models/block/stone.json': j({ parent: 'minecraft:block/cube_all', textures: { all: 'minecraft:block/stone' } }),
  'assets/minecraft/models/block/cube_all.json': j({ parent: 'minecraft:block/cube', textures: { particle: '#all' } }),
  'assets/minecraft/models/block/cube.json': j({}),
  'assets/minecraft/textures/block/stone.png': png(3),
  'assets/minecraft/items/dust.json': j({ model: { type: 'minecraft:model', model: 'minecraft:block/dust' } }),
  'assets/minecraft/models/block/dust.json': j({ textures: { particle: '#line', line: { sprite: 'block/dust', force_translucent: true } } }),
  'assets/minecraft/textures/block/dust.png': png(4),
  'assets/minecraft/items/ghost.json': j({ model: { type: 'minecraft:model', model: 'minecraft:item/ghost' } }),
}));
const jar = {
  read: index.read,
  readJson: <T>(path: string) => {
    const bytes = index.read(path);
    return bytes && (JSON.parse(strFromU8(bytes)) as T);
  },
};

describe('textureOf', () => {
  it('plain item', () => expect(textureOf(jar, 'minecraft:stick')?.[4]).toBe(1));
  it('select with fallback', () => expect(textureOf(jar, 'bow')?.[4]).toBe(2));
  it('block via parent chain', () => expect(textureOf(jar, 'minecraft:stone')?.[4]).toBe(3));
  it('sprite object behind a #ref', () => expect(textureOf(jar, 'dust')?.[4]).toBe(4));
  it('missing texture', () => expect(textureOf(jar, 'minecraft:ghost')).toBeUndefined());
});
