import { describe, expect, it } from 'vitest';
import { cameraViewMatrix } from './world3d';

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
