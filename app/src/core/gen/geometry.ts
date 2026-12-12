export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];

export function boxEdges(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, t = 0.05) {
	const lo: Vec3 = [Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2)];
	const hi: Vec3 = [Math.max(x1, x2) + 1, Math.max(y1, y2) + 1, Math.max(z1, z2) + 1];
	const bars: { pos: Vec3; scale: Vec3 }[] = [];
	for (let axis = 0; axis < 3; axis++) {
		const a = (axis + 1) % 3;
		const b = (axis + 2) % 3;
		for (const va of [lo[a], hi[a]]) {
			for (const vb of [lo[b], hi[b]]) {
				const pos: Vec3 = [0, 0, 0];
				const scale: Vec3 = [t, t, t];
				pos[axis] = lo[axis] - t / 2;
				scale[axis] = hi[axis] - lo[axis] + t;
				pos[a] = va - t / 2;
				pos[b] = vb - t / 2;
				bars.push({ pos, scale });
			}
		}
	}
	return bars;
}

export const quatMul = (a: Quat, b: Quat): Quat => [
	a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
	a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
	a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
	a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

export const rotate = (q: Quat, v: Vec3): Vec3 => {
	const u: Vec3 = [q[0], q[1], q[2]];
	const c1 = cross(u, v);
	const c2 = cross(u, c1);
	return [0, 1, 2].map((i) => v[i] + 2 * (q[3] * c1[i] + c2[i])) as Vec3;
};

/** A bar along +X scaled to (length, t, t), rotated by quat, positioned so it is centred on the segment a-b. */
export function segment(a: Vec3, b: Vec3, t = 0.05): { pos: Vec3; scale: Vec3; quat: Quat } {
	const d = [0, 1, 2].map((i) => b[i] - a[i]) as Vec3;
	const len = Math.hypot(...d);
	if (len === 0) return { pos: [...a], scale: [0, t, t], quat: [0, 0, 0, 1] };
	const u = d.map((v) => v / len);
	// shortest rotation X -> u is (X x u, 1 + X.u); antiparallel is 180 degrees around Z
	const q: Quat = [0, -u[2], u[1], 1 + u[0]];
	const n = Math.hypot(...q);
	const quat: Quat = u[0] < -1 + 1e-12 ? [0, 0, 1, 0] : [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
	const off = rotate(quat, [0, t / 2, t / 2]);
	return { pos: [a[0] - off[0], a[1] - off[1], a[2] - off[2]], scale: [len, t, t], quat };
}
