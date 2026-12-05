import { describe, expect, it } from 'vitest';
import type { Pose } from '@/app/core/gen/cutscene';
import { cameraViewMatrix, projector, rayPlane, rigEdges, screenRay } from './world3d';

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

describe('screen ray', () => {
	const pose: Pose = [10, 70, -5, 30, 20];
	it('goes through the centre along the view direction', () => {
		const { origin, dir } = screenRay(pose, 400, 300, 800, 600), a = 30 * Math.PI / 180, b = 20 * Math.PI / 180;
		expect(origin).toEqual([10, 70, -5]);
		[-Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)].forEach((v, i) => expect(dir[i]).toBeCloseTo(v));
	});
	it('inverts the overlay projection', () => {
		const project = projector(cameraViewMatrix(pose), 800, 600), point = [3, 62, 25], [x, y] = project(point[0], point[1], point[2])!;
		const { origin, dir } = screenRay(pose, x, y, 800, 600), t = Math.hypot(...point.map((v, i) => v - origin[i]));
		point.forEach((v, i) => expect(origin[i] + dir[i] * t).toBeCloseTo(v, 4));
	});
});

describe('ray and plane', () => {
	it('meets a horizontal plane ahead only', () => {
		expect(rayPlane([0, 10, 0], [0, -1, 0], [5, 4, 5], [0, 1, 0])).toEqual([0, 4, 0]);
		expect(rayPlane([0, 10, 0], [0, 1, 0], [5, 4, 5], [0, 1, 0])).toBeUndefined();
		expect(rayPlane([0, 10, 0], [1, 0, 0], [5, 4, 5], [0, 1, 0])).toBeUndefined();
	});
	it('meets a vertical plane facing the eye', () => {
		const at = rayPlane([0, 0, 0], [0, Math.SQRT1_2, Math.SQRT1_2], [2, 0, 10], [0, 0, 10])!;
		[0, 10, 10].forEach((v, i) => expect(at[i]).toBeCloseTo(v));
	});
});

describe('rig edges', () => {
	const rig = { id: 1, name: 'r', parts: [{ id: 'body', block: 'minecraft:stone', pivot: [0, 0, 0] as [number, number, number] }] };
	const actor = (rx: number) => ({ id: 1, name: 'a', entity: 'minecraft:item_display', data: '', ai: false, silent: true, invulnerable: true, gravity: true, rig: 1,
		keys: [{ t: 0, x: 10, y: 64, z: 10, rx, ry: 0, transition: 'linear' as const }] });
	const near = (edges: number[][][], p: number[]) => edges.some((e) => e.some((q) => q.every((v, i) => Math.abs(v - p[i]) < 1e-9)));
	it('puts a unit block part on the actor feet and turns it with the yaw', () => {
		const still = rigEdges(actor(0), rig, 0);
		expect(still).toHaveLength(12);
		expect(near(still, [11, 65, 11])).toBe(true);
		// yaw 90: local +X goes to world +Z, local +Z to world -X
		const turned = rigEdges(actor(90), rig, 0);
		expect(near(turned, [10, 64, 11])).toBe(true);
		expect(near(turned, [9, 64, 10])).toBe(true);
	});
});
