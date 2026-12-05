import { commandFormat, shellModel } from '@/types';
import { EYE_HEIGHT } from '@/app/core/mapFile';
import type { Cutscene, Selection } from './interface';
import { snapToTick } from './timeline';

export function receivePoint(cutscene: Cutscene, selection: Selection, time: number, position: { point: number[]; rotation: number[] }, armed: boolean): Selection {
	const actor = selection.kind === 'actor' ? selection.actor : selection.kind === 'key' ? selection.actor : undefined;
	const [x, eyeY, z] = position.point;
	const [rx, ry] = position.rotation;
	const pose = { x, y: eyeY - (actor ? EYE_HEIGHT : 0), z, rx, ry };
	if (armed && selection.kind === 'key') {
		Object.assign(selection.key, pose);
		return selection;
	}
	const key = { t: snapToTick(time), ...pose, transition: 'linear' as const };
	if (actor) {
		actor.keys.push(key);
		actor.keys.sort((a, b) => a.t - b.t);
		return { kind: 'key', key, actor };
	}
	const cameraKey = { ...key, cut: false };
	cutscene.camera.keys.push(cameraKey);
	cutscene.camera.keys.sort((a, b) => a.t - b.t);
	return { kind: 'key', key: cameraKey };
}

// In-game edits of a camera key (overlay point dialog). The key is the index-th by time (1-based, the overlay label number) and must still
// sit on the tick the overlay was drawn with: the file may have changed since. Returns whether the edit was applied.
export type PointEdit = { type: 'delete-point' | 'move-point'; id: number; index: number; tick: number };
export function applyPointEdit(cutscene: Cutscene, edit: PointEdit, position?: { point: number[]; rotation: number[] }): boolean {
	const key = [...cutscene.camera.keys].sort((a, b) => a.t - b.t)[edit.index - 1];
	if (!key || Math.round(key.t * 20) !== edit.tick) return false;
	if (edit.type === 'delete-point') cutscene.camera.keys.splice(cutscene.camera.keys.indexOf(key), 1);
	else if (position) receivePoint(cutscene, { kind: 'key', key }, key.t, position, true);
	return true;
}

export default {
	name: 'cutscene',
	builtin: true,
	fn: (args) => {
		const stof = (str: string) => parseFloat(parseFloat(str.slice(0, -1)).toFixed(1));
		switch (args[2]) {
		case 'open':
			if (!/^[0-9]+$/.test(args[3] ?? '')) throw new Error('Invalid cutscene id');
			return commandFormat(args, { type: 'open', id: Number(args[3]) }, false);
		case 'create':
			return commandFormat(args, { type: args[2] });
		case 'add-point':
			return commandFormat(args, {
				type: args[2],
				coordinates: {
					point: [stof(args[3]), stof(args[4]), stof(args[5])],
					rotation: [stof(args[6]), stof(args[7])],
				},
			}, false);
		case 'delete-point':
		case 'move-point': {
			const n = args.slice(3, 6);
			if (n.length !== 3 || n.some((v) => !/^[0-9]+$/.test(v)) || Number(n[1]) < 1) throw new Error('Invalid cutscene point');
			const edit = { type: args[2], id: Number(n[0]), index: Number(n[1]), tick: Number(n[2]) };
			if (args[2] === 'delete-point') return commandFormat(args, edit, false);
			const v = args.slice(6, 11).map(stof);
			if (v.length !== 5 || v.some((e) => !Number.isFinite(e))) throw new Error('Invalid cutscene point');
			return commandFormat(args, { ...edit, coordinates: { point: v.slice(0, 3), rotation: v.slice(3) } }, false);
		}
		default:
			return commandFormat(args, {
				error: 'command not exist'
			});
		}
	}
} as shellModel;
