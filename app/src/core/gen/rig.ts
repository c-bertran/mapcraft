import type { MapData } from '../mapFile.ts';
import { quatMul, rotate } from './geometry.ts';
import type { Quat, Vec3 } from './geometry.ts';

type Rig = NonNullable<MapData['rigs']>[number];
type Part = Rig['parts'][number];
export interface Pose { q: Quat; t: Vec3 }

const HALF = Math.PI / 360;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const axis = (deg: number, i: number): Quat => {
	const q: Quat = [0, 0, 0, Math.cos(deg * HALF)];
	q[i] = Math.sin(deg * HALF);
	return q;
};

/** Z first, then X, then Y. */
export const boneQuat = (rx: number, ry: number, rz: number): Quat => quatMul(axis(ry, 1), quatMul(axis(rx, 0), axis(rz, 2)));

/** M = M_parent * T(pivot) * R * T(-pivot), the pivots being absolute rest points. */
export function partPoses(rig: Rig, rot: (partId: string) => Quat): Map<string, Pose> {
	const out = new Map<string, Pose>();
	const pose = (p: Part): Pose => {
		const known = out.get(p.id);
		if (known) return known;
		const up: Pose = p.parent === undefined ? { q: [0, 0, 0, 1], t: [0, 0, 0] } : pose(rig.parts.find((r) => r.id === p.parent)!);
		const r = rot(p.id);
		const rp = rotate(r, p.pivot);
		const d = rotate(up.q, [p.pivot[0] - rp[0], p.pivot[1] - rp[1], p.pivot[2] - rp[2]]);
		const m: Pose = { q: quatMul(up.q, r), t: add(up.t, d) };
		out.set(p.id, m);
		return m;
	};
	rig.parts.forEach(pose);
	return out;
}

/** A block is drawn from its corner, an item around its centre. */
export function partTransform(part: Part, pose: Pose) {
	const s = part.scale ?? [1, 1, 1];
	const o = part.offset ?? [0, 0, 0];
	const h = part.item === undefined ? 0 : 0.5;
	const c: Vec3 = [part.pivot[0] + o[0] + h * s[0], part.pivot[1] + o[1] + h * s[1], part.pivot[2] + o[2] + h * s[2]];
	return { translation: add(rotate(pose.q, c), pose.t), left_rotation: pose.q, scale: [...s] as Vec3, right_rotation: [0, 0, 0, 1] as Quat };
}
