import { describe, expect, it } from 'vitest';
import { convertBbmodel, slug, type BbModel } from './bbmodel';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const fixture = (): BbModel => ({
	resolution: { width: 16, height: 16 },
	elements: [
		{ uuid: 'a', from: [-4, 12, -2], to: [4, 24, 2], origin: [0, 12, 0], faces: { north: { uv: [0, 0, 4, 4], texture: 0 }, south: { texture: null } } },
		{ uuid: 'b', from: [-4, 24, -4], to: [4, 32, 4], origin: [0, 24, 0], rotation: [0, 0, 30], faces: { up: { uv: [0, 0, 8, 8], texture: 0 } } },
	],
	outliner: [{ name: 'Body', origin: [0, 12, 0], children: ['a', { name: 'Head', origin: [0, 24, 0], children: ['b'] }] }],
	textures: [{ source: `data:image/png;base64,${PNG}` }],
});
const dir = 'assets/mapcraft_rig/models/item/';
const read = (files: Record<string, string | Uint8Array>, path: string) => JSON.parse(files[path] as string);

describe('convertBbmodel', () => {
	const out = convertBbmodel(fixture(), 'My Hero');

	it('makes one part per bone with its parent and pivot in blocks', () => {
		expect(out.parts.map((p) => [p.id, p.parent, p.pivot])).toEqual([['body', undefined, [0, 0.75, 0]], ['head', 'body', [0, 1.5, 0]]]);
		expect(out.parts[0]).toMatchObject({ item: 'minecraft:paper', model: 'mapcraft_rig:my_hero/body', offset: [-0.5, -0.5, -0.5], scale: [1, 1, 1] });
	});

	it('writes the model with coordinates relative to the pivot, and the item', () => {
		const model = read(out.files, `${dir}my_hero/body.json`);
		expect(model.elements[0]).toMatchObject({ from: [4, 8, 6], to: [12, 20, 10], faces: { north: { uv: [0, 0, 4, 4], texture: '#0' } } });
		expect(model.textures).toEqual({ 0: 'mapcraft_rig:item/my_hero/0', particle: 'mapcraft_rig:item/my_hero/0' });
		expect(read(out.files, 'assets/mapcraft_rig/items/my_hero/body.json')).toEqual({ model: { type: 'minecraft:model', model: 'mapcraft_rig:item/my_hero/body' } });
	});

	it('decodes the texture', () => {
		const png = out.files['assets/mapcraft_rig/textures/item/my_hero/0.png'] as Uint8Array;
		expect([...png.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
	});

	it('rounds an impossible rotation and warns', () => {
		expect(read(out.files, `${dir}my_hero/head.json`).elements[0].rotation).toEqual({ origin: [8, 8, 8], axis: 'z', angle: 22.5 });
		expect(out.warnings).toHaveLength(1);
		expect(out.warnings[0]).toContain('cannot be expressed');
	});

	it('scales a model that overflows and compensates on the part', () => {
		const big = fixture();
		big.elements![0].to = [60, 24, 2];
		const res = convertBbmodel(big, 'big');
		expect(res.parts[0].scale![0]).toBeGreaterThan(1);
		expect(Math.max(...read(res.files, `${dir}big/body.json`).elements[0].to)).toBeLessThanOrEqual(32);
		expect(res.parts[0].offset![0]).toBeCloseTo(-res.parts[0].scale![0] / 2, 3);
	});

	it('keeps loose cubes in a root bone and empty parent bones as air, with bone rotation precedence', () => {
		const res = convertBbmodel({
			elements: [{ uuid: 'c', name: 'loose', from: [0, 0, 0], to: [1, 1, 1] }, { uuid: 'd', from: [0, 0, 0], to: [1, 1, 1], rotation: [0, 45, 0] }],
			groups: [{ uuid: 'g', name: 'Empty', children: [{ name: 'Leg', rotation: [22.5, 0, 0], children: ['d'] }] }],
			outliner: ['c', 'g'],
		}, 'x');
		expect(res.parts.map((p) => [p.id, p.parent, p.item])).toEqual([['root', undefined, 'minecraft:paper'], ['empty', 'root', 'minecraft:air'], ['leg', 'empty', 'minecraft:paper']]);
		expect(res.warnings).toEqual(['Leg/d: cube and bone are both rotated, the bone rotation is dropped']);
		expect(read(res.files, `${dir}x/leg.json`).elements[0].rotation).toMatchObject({ axis: 'y', angle: 45 });
	});

	it('skips a texture that is not an embedded PNG and warns when no cube is found', () => {
		const res = convertBbmodel({ textures: [{ source: 'x.png' }] }, 'none');
		expect(res.warnings).toEqual(['texture 0: not an embedded PNG, skipped', 'no cube found']);
	});

	it('slugs names', () => {
		expect(slug('Été  Rig!')).toBe('ete_rig');
	});
});
