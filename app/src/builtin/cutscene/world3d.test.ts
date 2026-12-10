import { describe, expect, it } from 'vitest';
import { rigEdges } from './world3d';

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
