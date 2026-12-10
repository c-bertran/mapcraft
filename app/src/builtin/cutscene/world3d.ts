import { prepare, rigTransforms, sample } from '@/app/core/gen/cutscene';
import { rotate, type Vec3 } from '@/app/core/gen/geometry';
import type { Actor, Rig } from './interface';

/** Edges of every rig part box of `actor` at `time`, in world space: the parts' transformations under the actor's position and yaw. */
export function rigEdges(actor: Actor, rig: Rig, time: number): number[][][] {
	const [x, y, z, yaw] = sample(prepare(actor.keys), time, false), a = yaw * Math.PI / 180;
	// An entity with yaw θ turns its local +Z towards (-sin θ, 0, cos θ)
	const world = (p: number[]) => [x + p[0] * Math.cos(a) - p[2] * Math.sin(a), y + p[1], z + p[0] * Math.sin(a) + p[2] * Math.cos(a)];
	const edges: number[][][] = [];
	for (const [id, tf] of rigTransforms(actor, rig, Math.round(time * 20))) {
		const lo = rig.parts.find((p) => p.id === id)?.item === undefined ? 0 : -0.5; // a block is drawn from its corner, an item around its centre
		const corner = (i: number) => world(rotate(tf.left_rotation, [0, 1, 2].map((k) => (lo + (i >> k & 1)) * tf.scale[k]) as Vec3).map((v, k) => v + tf.translation[k]));
		for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) edges.push([corner(i), corner(i | bit)]);
	}
	return edges;
}
