import { prepare, rigTransforms, sample, type Pose } from '@/app/core/gen/cutscene';
import { rotate, type Vec3 } from '@/app/core/gen/geometry';
import type { Actor, Rig } from './interface';

/** Minecraft eye pose to the column-major view matrix used by the world renderer. */
export function cameraViewMatrix([x, y, z, yaw, pitch]: Pose): Float32Array {
	const yawRad = yaw * Math.PI / 180, pitchRad = pitch * Math.PI / 180;
	const sy = Math.sin(yawRad), cy = Math.cos(yawRad), sp = Math.sin(pitchRad), cp = Math.cos(pitchRad);
	const right = [-cy, 0, -sy], up = [-sy * sp, cp, cy * sp], back = [sy * cp, sp, -cy * cp];
	return new Float32Array([
		right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
		-(right[0] * x + right[2] * z), -(up[0] * x + up[1] * y + up[2] * z), -(back[0] * x + back[1] * y + back[2] * z), 1,
	]);
}

// Same projection as the renderer: vertical field of view 70°, near 0.1, far 500.
const focal = (height: number) => height / (2 * Math.tan(35 * Math.PI / 180));

/** World point to CSS pixels of a width × height view, or undefined behind the eye or past the far plane. */
export function projector(m: Float32Array, width: number, height: number) {
	const f = focal(height);
	return (x: number, y: number, z: number): [number, number] | undefined => {
		const vz = m[2] * x + m[6] * y + m[10] * z + m[14];
		if (vz >= -0.1 || vz < -500) return;
		const s = f / -vz;
		return [width / 2 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * s, height / 2 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * s];
	};
}

/** Ray from the eye of `pose` through a pixel, the inverse of `projector`; `dir` has unit length. */
export function screenRay(pose: Pose, x: number, y: number, width: number, height: number) {
	const m = cameraViewMatrix(pose), f = focal(height), cx = (x - width / 2) / f, cy = (height / 2 - y) / f;
	// Rows of m are the camera axes (right, up, back): forward is -back.
	const dir = [0, 1, 2].map((i) => m[i * 4] * cx + m[i * 4 + 1] * cy - m[i * 4 + 2]), length = Math.hypot(...dir);
	return { origin: pose.slice(0, 3), dir: dir.map((v) => v / length) };
}

/** Where the ray meets the plane through `point` with `normal`, or undefined when parallel or behind. */
export function rayPlane(origin: number[], dir: number[], point: number[], normal: number[]): number[] | undefined {
	const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d = dot(dir, normal);
	if (Math.abs(d) < 1e-6) return;
	const t = dot(point.map((v, i) => v - origin[i]), normal) / d;
	return t > 0 ? origin.map((v, i) => v + dir[i] * t) : undefined;
}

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
