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
			return commandFormat(args, {
				type: args[2],
				coordinates: {
					point: [stof(args[3]), stof(args[4]), stof(args[5])]
				},
			}, false);
		default:
			return commandFormat(args, {
				error: 'command not exist'
			});
		}
	}
} as shellModel;
