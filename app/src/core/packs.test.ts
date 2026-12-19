import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { installPacks } from './packs';

const mcmeta = (pack: object) => strToU8(JSON.stringify({ pack }));
const dz = zipSync({ 'pack.mcmeta': mcmeta({ min_format: [1, 0], max_format: [1, 0], description: 'd' }), 'data/mapcraft/function/a.mcfunction': strToU8('say hi') });
const ez = zipSync({ 'pack.mcmeta': mcmeta({ description: 'e' }), 'data/mapcraft-editor/function/b.mcfunction': strToU8('say edit') });
const rz = zipSync({ 'pack.mcmeta': mcmeta({ pack_format: 34, supported_formats: [1, 2], description: 'r' }), 'assets/minecraft/x.txt': strToU8('x') });

describe('installPacks', () => {
  const files = installPacks(dz, ez, rz, { data_major: 121, data_minor: 0, resource_major: 97, resource_minor: 1 });
  it('places files under the right roots', () => {
    expect(Object.keys(files.datapack).sort()).toEqual([
      'datapacks/mapcraft-editor/data/mapcraft-editor/function/b.mcfunction',
      'datapacks/mapcraft-editor/pack.mcmeta',
      'datapacks/mapcraft/data/mapcraft/function/a.mcfunction',
      'datapacks/mapcraft/pack.mcmeta',
    ]);
    expect(Object.keys(files.resourcepack).sort()).toEqual(['assets/minecraft/x.txt', 'pack.mcmeta']);
  });
  it('rewrites formats per pack', () => {
    const d = JSON.parse(files.datapack['datapacks/mapcraft/pack.mcmeta'] as string).pack;
    const r = JSON.parse(files.resourcepack['pack.mcmeta'] as string).pack;
    expect(d).toMatchObject({ min_format: [121, 0], max_format: [121, 0], description: 'd' });
    const e = JSON.parse(files.datapack['datapacks/mapcraft-editor/pack.mcmeta'] as string).pack;
    expect(e).toMatchObject({ min_format: [121, 0], max_format: [121, 0], description: 'e' });
    expect(r).toEqual({ min_format: [97, 1], max_format: [97, 1], description: 'r' });
  });
});
