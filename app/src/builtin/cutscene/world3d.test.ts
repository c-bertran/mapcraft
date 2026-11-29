import { describe, expect, it } from 'vitest';
import { cameraViewMatrix, fluidTextureIds, opaqueModel, textureId } from './world3d';

describe('camera view matrix', () => {
	const transform = (m: Float32Array, [x, y, z]: number[]) => [
		m[0] * x + m[4] * y + m[8] * z + m[12],
		m[1] * x + m[5] * y + m[9] * z + m[13],
		m[2] * x + m[6] * y + m[10] * z + m[14],
	];
	const expectForward = (actual: number[]) => {
		expect(actual[0]).toBeCloseTo(0); expect(actual[1]).toBeCloseTo(0); expect(actual[2]).toBeCloseTo(-1);
	};
	it('centers points ahead of the eye for Minecraft yaw and pitch', () => {
		expectForward(transform(cameraViewMatrix([2, 3, 4, 0, 0]), [2, 3, 5]));
		expectForward(transform(cameraViewMatrix([2, 3, 4, 90, 0]), [1, 3, 4]));
		expectForward(transform(cameraViewMatrix([2, 3, 4, 0, 90]), [2, 2, 4]));
		expectForward(transform(cameraViewMatrix([2, 3, 4, 0, -90]), [2, 4, 4]));
	});
});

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

