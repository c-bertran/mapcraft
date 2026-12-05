import { describe, expect, it } from 'vitest';
import { chunkBounds, chunksNear, voxelRay } from './scene.ts';

describe('chunksNear', () => {
	it('follows a long path instead of its bounding box', () => {
		const path = Array.from({ length: 201 }, (_, i) => [i * 10, i * 10]); // 2000 blocks along the diagonal
		const chunks = chunksNear(path, 48);
		expect(chunks).toContainEqual([0, 0]);
		expect(chunks).toContainEqual([125, 125]);
		expect(chunks).not.toContainEqual([125, 0]); // far corner of the box
		expect(chunks.length).toBeLessThan(126 * 126 / 10);
		expect(new Set(chunks.map(String)).size).toBe(chunks.length);
	});
	it('handles negative coordinates', () => {
		expect(chunksNear([[-1, -1]], 0)).toEqual([[-1, -1]]);
		expect(chunkBounds([[-1, -1], [0, 2]])).toEqual({ x0: -16, z0: -16, x1: 15, z1: 47 });
	});
});

describe('voxelRay', () => {
	const ground = (x: number, y: number) => y <= 63;
	it('hits the top face of the ground below', () => {
		const d = [0.6, -0.8, 0];
		const hit = voxelRay([0.5, 70.5, -3.5], d, 100, ground)!;
		expect(hit.block).toEqual([5, 63, -4]);
		expect(hit.face).toEqual([0, 1, 0]);
		expect(70.5 + d[1] * hit.t).toBeCloseTo(64);
	});
	it('hits a wall by its side and stops at max', () => {
		const wall = (x: number) => x === -3;
		expect(voxelRay([0.5, 64, 0.5], [-1, 0, 0], 100, wall)).toEqual({ block: [-3, 64, 0], face: [1, 0, 0], t: 2.5 });
		expect(voxelRay([0.5, 64, 0.5], [-1, 0, 0], 2, wall)).toBeUndefined();
		expect(voxelRay([0.5, 64, 0.5], [0, 1, 0], 50, ground)).toBeUndefined();
	});
});
