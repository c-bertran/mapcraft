export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number]; // x, y, z, w

export interface Bar { pos: Vec3; scale: Vec3 }
export interface Segment { pos: Vec3; scale: Vec3; quat: Quat }

/** 12 edges of the box x1..z2 (inclusive blocks, so it spans min..max+1), unrotated bars of thickness t centred on each edge. pos = min corner of the bar. */
export function boxEdges(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, t = 0.05): Bar[] {
	const lo: Vec3 = [Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2)];
	const hi: Vec3 = [Math.max(x1, x2) + 1, Math.max(y1, y2) + 1, Math.max(z1, z2) + 1];
	const bars: Bar[] = [];
	for (let axis = 0; axis < 3; axis++) {
		const a = (axis + 1) % 3, b = (axis + 2) % 3;
		for (const va of [lo[a], hi[a]]) for (const vb of [lo[b], hi[b]]) {
			const pos: Vec3 = [0, 0, 0];
			const scale: Vec3 = [t, t, t];
			pos[axis] = lo[axis] - t / 2;
			scale[axis] = hi[axis] - lo[axis] + t;
			pos[a] = va - t / 2;
			pos[b] = vb - t / 2;
			bars.push({ pos, scale });
		}
	}
	return bars;
}

/** Hamilton product a*b: b applies first. */
export const quatMul = (a: Quat, b: Quat): Quat => [
	a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
	a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
	a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
	a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

const norm = (q: Quat): Quat => {
	const n = Math.hypot(...q);
	return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};

export const rotate = (q: Quat, v: Vec3): Vec3 => {
	const [x, y, z, w] = q;
	// v' = v + 2w(u x v) + 2 u x (u x v), u = (x,y,z)
	const c1: Vec3 = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
	const c2: Vec3 = [y * c1[2] - z * c1[1], z * c1[0] - x * c1[2], x * c1[1] - y * c1[0]];
	return [v[0] + 2 * (w * c1[0] + c2[0]), v[1] + 2 * (w * c1[1] + c2[1]), v[2] + 2 * (w * c1[2] + c2[2])];
};

/**
 * Bar between a and b: unit cube scaled to (length, t, t) along +X, rotated by quat about the entity origin.
 * pos is the entity position, offset so the bar is centred on the segment. Roll around the segment is arbitrary.
 */
export function segment(a: Vec3, b: Vec3, t = 0.05): Segment {
	const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const len = Math.hypot(...d);
	if (len === 0) return { pos: [a[0], a[1], a[2]], scale: [0, t, t], quat: [0, 0, 0, 1] };
	const u: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
	// shortest rotation X -> u: (X x u, 1 + X.u); antiparallel -> 180 deg around Z
	const quat: Quat = u[0] < -1 + 1e-12 ? [0, 0, 1, 0] : norm([0, -u[2], u[1], 1 + u[0]]);
	const off = rotate(quat, [0, t / 2, t / 2]);
	return { pos: [a[0] - off[0], a[1] - off[1], a[2] - off[2]], scale: [len, t, t], quat };
}

/** Minecraft yaw/pitch degrees (yaw 0 = +Z, 90 = -X; pitch +90 = down) to the quaternion turning +Z onto the look direction: Ry(-yaw) * Rx(pitch). */
export function yawPitchQuat(yaw: number, pitch: number): Quat {
	const h = Math.PI / 360; // half angle in rad per degree
	const [sy, cy] = [Math.sin(-yaw * h), Math.cos(-yaw * h)];
	const [sp, cp] = [Math.sin(pitch * h), Math.cos(pitch * h)];
	return [cy * sp, sy * cp, -sy * sp, cy * cp];
}
