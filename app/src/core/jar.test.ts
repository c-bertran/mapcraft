import { strToU8, zipSync } from 'fflate';
import { expect, test } from 'vitest';
import { openJar, packVersion } from './jar';

const pv = { data_major: 121, data_minor: 0, resource_major: 97, resource_minor: 1 };
const zip = (files: Parameters<typeof zipSync>[0]) => openJar(zipSync(files));
const big = 'abc'.repeat(1000);

const jar = zip({
  'version.json': strToU8(JSON.stringify({ id: '26.3', pack_version: pv })),
  'assets/minecraft/lang/en_us.json': [strToU8('{"a":"b"}'), { level: 0 }],
  'assets/minecraft/textures/block/stone.txt': [strToU8(big), { level: 9 }],
});

test('packVersion', () => expect(packVersion(jar)).toEqual(pv));
test('read stored and deflated', () => {
  expect(jar.readJson('assets/minecraft/lang/en_us.json')).toEqual({ a: 'b' });
  expect(jar.readText('assets/minecraft/textures/block/stone.txt')).toBe(big);
  expect(jar.read('assets/minecraft/textures/block/stone.txt')).toBeInstanceOf(Uint8Array);
});
test('list with prefix', () => {
  expect(jar.list('assets/minecraft/textures/')).toEqual(['assets/minecraft/textures/block/stone.txt']);
  expect(jar.list()).toHaveLength(3);
});
test('missing entry', () => {
  expect(jar.read('nope')).toBeUndefined();
  expect(jar.readText('nope')).toBeUndefined();
  expect(jar.readJson('nope')).toBeUndefined();
});
test('invalid input', () => {
  expect(() => openJar(new Uint8Array([1, 2, 3]))).toThrow(/Not a valid jar/);
  expect(() => packVersion(zip({ 'version.json': strToU8('{}') }))).toThrow(/pack_version/);
  expect(() => packVersion(zip({ 'x': strToU8('1') }))).toThrow(/not found/);
});
