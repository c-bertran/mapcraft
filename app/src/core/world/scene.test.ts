import { describe, expect, it } from 'vitest';
import { chunkBounds, chunksNear } from './scene.ts';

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
