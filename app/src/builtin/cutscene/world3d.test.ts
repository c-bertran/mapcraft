import { describe, expect, it } from 'vitest';
import { fluidTextureIds, opaqueModel, textureId } from './world3d';

describe('3D block resources', () => {
	it('uses namespaced atlas IDs', () => {
		expect(textureId('block/stone')).toBe('minecraft:block/stone');
		expect(textureId('other:block/stone')).toBe('other:block/stone');
	});
	it('includes the fluid renderer textures only when needed', () => {
		const block = (id: string, properties: Record<string, string> = {}) => ({ x: 0, y: 0, z: 0, id, properties });
		expect(fluidTextureIds([block('minecraft:stone')])).toEqual([]);
		expect(fluidTextureIds([block('minecraft:water'), block('minecraft:lava')])).toEqual([
			'minecraft:block/water_still', 'minecraft:block/water_flow', 'minecraft:block/lava_still', 'minecraft:block/lava_flow',
		]);
		expect(fluidTextureIds([block('minecraft:oak_slab', { waterlogged: 'true' })])).toEqual([
			'minecraft:block/water_still', 'minecraft:block/water_flow',
		]);
	});
	it('only culls complete cubes with opaque face textures', () => {
		const faces = Object.fromEntries(['up', 'down', 'north', 'south', 'east', 'west'].map((side) => [side, { texture: '#all' }]));
		const model = { textures: { all: 'block/stone' }, elements: [{ from: [0, 0, 0], to: [16, 16, 16], faces }] };
		const opaque = new Set(['minecraft:block/stone']);
		expect(opaqueModel(model, opaque)).toBe(true);
		expect(opaqueModel(model, new Set())).toBe(false);
		expect(opaqueModel({ ...model, elements: [{ ...model.elements[0], to: [16, 8, 16] }] }, opaque)).toBe(false);
		expect(opaqueModel({ ...model, elements: [{ ...model.elements[0], faces: { up: faces.up } }] }, opaque)).toBe(false);
	});
});

