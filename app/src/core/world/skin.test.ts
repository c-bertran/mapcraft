import { describe, expect, it } from 'vitest';
import { playerVertices, squareSkin } from './skin';

const points = (v: Float32Array) => Array.from({ length: v.length / 6 }, (_, i) => [...v.subarray(i * 6, i * 6 + 6)]);

describe('player model', () => {
	it('stands 2 blocks high on its feet, 72 quads with the outer layer', () => {
		const v = points(playerVertices(false, 10, 64, -5, 0));
		expect(v.length).toBe(12 * 6 * 4);
		const ys = v.map((p) => p[1]);
		expect(Math.min(...ys)).toBeCloseTo(64 - 0.25 / 16);
		expect(Math.max(...ys)).toBeCloseTo(66 + 0.5 / 16);
		expect(v.every((p) => p[3] >= 0 && p[3] <= 1 && p[4] >= 0 && p[4] <= 1)).toBe(true);
	});
	it('faces south at yaw 0 and west at yaw 90: the face texture is on that side', () => {
		// the head front: u 8..16, v 8..16 of the 64 px skin
		const front = (yaw: number) => points(playerVertices(false, 0, 0, 0, yaw)).filter((p) => p[3] >= 8 / 64 && p[3] <= 16 / 64 && p[4] >= 8 / 64 && p[4] <= 16 / 64 && p[1] > 1.5);
		expect(front(0).every((p) => p[2] === 0.25)).toBe(true);
		expect(front(90).every((p) => Math.abs(p[0] + 0.25) < 1e-6)).toBe(true);
	});
	it('puts the right arm on the right: west of a player facing south, 3 pixels wide when slim', () => {
		const arm = (slim: boolean) => points(playerVertices(slim, 0, 0, 0, 0)).filter((p) => p[3] > 40 / 64 && p[3] <= 56 / 64 && p[4] > 16 / 64 && p[4] < 32 / 64);
		expect(Math.max(...arm(false).map((p) => p[0]))).toBeCloseTo(-0.25);
		expect(Math.min(...arm(false).map((p) => p[0]))).toBeCloseTo(-0.5);
		expect(Math.min(...arm(true).map((p) => p[0]))).toBeCloseTo(-7 / 16);
	});
	it('squares a 64x32 skin: the left limbs copy the right ones', () => {
		const old = new Uint8Array(64 * 32 * 4);
		old.set([1, 2, 3, 255], (20 * 64 + 44) * 4); // right arm
		const sq = squareSkin(64, 32, old);
		expect(sq.length).toBe(64 * 64 * 4);
		expect([...sq.subarray((52 * 64 + 36) * 4, (52 * 64 + 36) * 4 + 4)]).toEqual([1, 2, 3, 255]);
		expect(() => squareSkin(32, 32, old)).toThrow();
	});
});
