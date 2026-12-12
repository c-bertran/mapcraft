import { prepare, rigTransforms, sample } from '@/app/core/gen/cutscene';
import { rotate, type Vec3 } from '@/app/core/gen/geometry';
import type { Actor, Rig } from './interface';

export function rigEdges(actor: Actor, rig: Rig, time: number): number[][][] {
	const [x, y, z, yaw] = sample(prepare(actor.keys), time, false);
	const a = yaw * Math.PI / 180;
	const world = (p: number[]) => [x + p[0] * Math.cos(a) - p[2] * Math.sin(a), y + p[1], z + p[0] * Math.sin(a) + p[2] * Math.cos(a)];
	const edges: number[][][] = [];
	for (const [id, tf] of rigTransforms(actor, rig, Math.round(time * 20))) {
		const lo = rig.parts.find((p) => p.id === id)?.item === undefined ? 0 : -0.5;
		const corner = (i: number) => {
			const local = rotate(tf.left_rotation, [0, 1, 2].map((k) => (lo + (i >> k & 1)) * tf.scale[k]) as Vec3);
			return world(local.map((v, k) => v + tf.translation[k]));
		};
		for (let i = 0; i < 8; i++) {
			for (const bit of [1, 2, 4]) {
				if (!(i & bit)) edges.push([corner(i), corner(i | bit)]);
			}
		}
	}
	return edges;
}
