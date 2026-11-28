import { describe, expect, it } from 'vitest';
import { boxEdges, segment, yawPitchQuat } from './geometry';
import type { Quat, Vec3 } from './geometry';

const close = (a: readonly number[], b: readonly number[]) => {
	expect(a).toHaveLength(b.length);
	a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(1e-6));
};
const s = Math.SQRT1_2;

describe('boxEdges', () => {
	it('1x1x1 block', () => {
		const e = boxEdges(0, 0, 0, 0, 0, 0, 0.1);
		expect(e).toHaveLength(12);
		close(e[0].pos, [-0.05, -0.05, -0.05]);
		close(e[0].scale, [1.1, 0.1, 0.1]);
		close(e[11].pos, [0.95, 0.95, -0.05]); // last Z-axis bar at x=1,y=1
		close(e[11].scale, [0.1, 0.1, 1.1]);
	});
	it('2x3x4 box, swapped corners', () => {
		const e = boxEdges(1, 4, 6, 0, 2, 3, 0.1);
		const xs = e.filter((b) => b.scale[0] > 1);
		expect(xs).toHaveLength(4);
		close(xs[0].scale, [2.1, 0.1, 0.1]);
		close(xs[0].pos, [-0.05, 1.95, 2.95]);
		close(e.find((b) => b.scale[1] > 1)!.scale, [0.1, 3.1, 0.1]);
		close(e.find((b) => b.scale[2] > 1)!.scale, [0.1, 0.1, 4.1]);
	});
});

describe('segment', () => {
	const cases: [string, Vec3, Quat, number][] = [
		['+X', [1, 0, 0], [0, 0, 0, 1], 1],
		['+Y', [0, 1, 0], [0, 0, s, s], 1],
		['+Z', [0, 0, 1], [0, -s, 0, s], 1],
		['-X', [-1, 0, 0], [0, 0, 1, 0], 1],
	];
	for (const [name, b, q, len] of cases) it(`along ${name}`, () => {
		const r = segment([0, 0, 0], b, 0.1);
		close(r.quat, q);
		close(r.scale, [len, 0.1, 0.1]);
	});
	it('centres the rotated bar on the segment', () => {
		close(segment([0, 0, 0], [0, 1, 0], 0.1).pos, [0.05, 0, -0.05]);
	});
	it('diagonal', () => {
		const r = segment([0, 0, 0], [1, 1, 0], 0.1);
		close(r.scale, [Math.SQRT2, 0.1, 0.1]);
		const a = Math.PI / 8; // 45 deg about Z
		close(r.quat, [0, 0, Math.sin(a), Math.cos(a)]);
	});
});

describe('yawPitchQuat', () => {
	it('yaw 0/90/180', () => {
		close(yawPitchQuat(0, 0), [0, 0, 0, 1]);
		close(yawPitchQuat(90, 0), [0, -s, 0, s]);
		close(yawPitchQuat(180, 0), [0, -1, 0, 0]);
	});
	it('pitch +-90', () => {
		close(yawPitchQuat(0, 90), [s, 0, 0, s]);
		close(yawPitchQuat(0, -90), [-s, 0, 0, s]);
	});
});
