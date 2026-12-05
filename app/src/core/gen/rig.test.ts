import { describe, expect, it } from 'vitest';
import { boneQuat, partPoses, partTransform } from './rig';
import { rotate as rotateBy } from './geometry';
import type { Quat, Vec3 } from './geometry';

const S = Math.SQRT1_2;
const near = (a: readonly number[], b: readonly number[]) => b.forEach((x, i) => expect(a[i]).toBeCloseTo(x, 9));
const rig = { id: 1, name: 'r', parts: [
	{ id: 'body', block: 'minecraft:stone', pivot: [0, 0, 0] as Vec3, offset: [-0.5, 0, -0.5] as Vec3 },
	{ id: 'arm', parent: 'body', block: 'minecraft:stone', pivot: [1, 1, 0] as Vec3 },
	{ id: 'hand', parent: 'arm', item: 'minecraft:stick', pivot: [2, 1, 0] as Vec3, scale: [0.5, 0.5, 0.5] as Vec3 },
] };
const only = (rots: Record<string, Quat>) => (id: string): Quat => rots[id] ?? [0, 0, 0, 1];

describe('rig forward kinematics', () => {
	it('rest pose puts a block corner at pivot + offset and an item centre half a scale further', () => {
		const poses = partPoses(rig, only({}));
		near(partTransform(rig.parts[0], poses.get('body')!).translation, [-0.5, 0, -0.5]);
		near(partTransform(rig.parts[2], poses.get('hand')!).translation, [2.25, 1.25, 0.25]);
		expect(partTransform(rig.parts[0], poses.get('body')!).scale).toEqual([1, 1, 1]);
	});

	it('a parent turned 90 degrees about Y carries its child corner to an exact point', () => {
		const poses = partPoses(rig, only({ body: boneQuat(0, 90, 0) }));
		// body pivot is the origin: Ry(90) maps (x,y,z) to (z,y,-x); the arm corner (1,1,0) goes to (0,1,-1)
		near(partTransform(rig.parts[1], poses.get('arm')!).translation, [0, 1, -1]);
		near(poses.get('arm')!.q, [0, S, 0, S]);
	});

	it('a child of a rotated parent rotated again composes both levels', () => {
		// arm pivots on (1,1,0): Rz(90) maps hand corner-centre (2.25,1.25,0.25) about it to (1,1,0) + (-0.25,1.25,0.25)
		const poses = partPoses(rig, only({ arm: boneQuat(0, 0, 90), body: boneQuat(0, 90, 0) }));
		const t = partTransform(rig.parts[2], poses.get('hand')!).translation;
		// in the body frame the hand centre is (0.75, 2.25, 0.25); Ry(90) then gives (0.25, 2.25, -0.75)
		near(t, [0.25, 2.25, -0.75]);
	});

	it('applies Z, then X, then Y', () => {
		// Z first: (1,0,0) -> (0,1,0) by Rz(90); X(90) turns it to (0,0,1); Y(90) then gives (1,0,0)
		near(rotateBy(boneQuat(90, 90, 90), [1, 0, 0]), [1, 0, 0]);
		// the other order (Y, then X, then Z) would end elsewhere: (1,0,0) -> (0,0,-1) -> (0,1,0) -> (-1,0,0)
		near(rotateBy(boneQuat(90, 90, 0), [1, 0, 0]), [0, 0, -1]);
		near(rotateBy(boneQuat(90, 0, 90), [1, 0, 0]), [0, 0, 1]);
	});
});
