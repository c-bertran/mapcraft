import type { MapData } from '../mapFile.ts';
import { quatMul, rotate } from './geometry.ts';
import type { Quat, Vec3 } from './geometry.ts';

type Rig = NonNullable<MapData['rigs']>[number];
type Part = Rig['parts'][number];
export interface Pose { q: Quat; t: Vec3 }

const H = Math.PI / 360; // half angle in rad per degree
const axis = (deg: number, i: number): Quat => { const q: Quat = [0, 0, 0, Math.cos(deg * H)]; q[i] = Math.sin(deg * H); return q; };

/** Bone angles in degrees to a quaternion: Z first, then X, then Y (q = qY * qX * qZ). */
export const boneQuat = (rx: number, ry: number, rz: number): Quat => quatMul(axis(ry, 1), quatMul(axis(rx, 0), axis(rz, 2)));

/** Rigid transform of every part in rig space: M = M_parent * T(pivot) * R * T(-pivot), pivots being absolute rest points. */
export function partPoses(rig: Rig, rot: (partId: string) => Quat): Map<string, Pose> {
	const out = new Map<string, Pose>();
	const pose = (p: Part): Pose => {
		const known = out.get(p.id);
		if (known) return known;
		const up = p.parent === undefined ? { q: [0, 0, 0, 1] as Quat, t: [0, 0, 0] as Vec3 } : pose(rig.parts.find((r) => r.id === p.parent)!);
		const r = rot(p.id), rp = rotate(r, p.pivot);
		const d = rotate(up.q, [p.pivot[0] - rp[0], p.pivot[1] - rp[1], p.pivot[2] - rp[2]]);
		const m: Pose = { q: quatMul(up.q, r), t: [up.t[0] + d[0], up.t[1] + d[1], up.t[2] + d[2]] };
		out.set(p.id, m);
		return m;
	};
	rig.parts.forEach(pose);
	return out;
}

/** The display transformation of a part: a block is drawn from its corner, an item around its centre. */
export function partTransform(part: Part, pose: Pose) {
	const s = part.scale ?? [1, 1, 1], o = part.offset ?? [0, 0, 0], h = part.item === undefined ? 0 : 0.5;
	const c: Vec3 = [part.pivot[0] + o[0] + h * s[0], part.pivot[1] + o[1] + h * s[1], part.pivot[2] + o[2] + h * s[2]];
	const r = rotate(pose.q, c);
	return { translation: [r[0] + pose.t[0], r[1] + pose.t[1], r[2] + pose.t[2]] as Vec3, left_rotation: pose.q, scale: [...s] as Vec3, right_rotation: [0, 0, 0, 1] as Quat };
}
