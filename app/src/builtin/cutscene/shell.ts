import { commandFormat, shellModel } from '@/types';
import { EYE_HEIGHT } from '@/app/core/mapFile';
import type { Cutscene, Position, Selection } from './interface';
import { freeTime } from './timeline';

export function receivePoint(cutscene: Cutscene, selection: Selection, time: number, position: Position, armed: boolean): Selection {
	const actor = selection.kind === 'actor' || selection.kind === 'key' ? selection.actor : undefined;
	const [x, eyeY, z] = position.point;
	const [rx, ry] = position.rotation;
	const pose = { x, y: eyeY - (actor ? EYE_HEIGHT : 0), z, rx, ry };
	if (armed && selection.kind === 'key') {
		Object.assign(selection.key, pose);
		return selection;
	}
	const key = { t: freeTime(actor?.keys ?? cutscene.camera.keys, time), ...pose, transition: 'linear' as const };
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

type PointEdit = { type: 'delete-point' | 'move-point'; id: number; index: number; tick: number; actor?: number };

// An actor key (edit.actor is the actor id) is stored at the feet: without an actor in the selection, receivePoint keeps the point as is
export function applyPointEdit(cutscene: Cutscene, edit: PointEdit, position?: Position): boolean {
	const keys = edit.actor === undefined ? cutscene.camera.keys : cutscene.actors.find((a) => a.id === edit.actor)?.keys;
	const key = [...keys ?? []].sort((a, b) => a.t - b.t)[edit.index - 1];
	if (!key || Math.round(key.t * 20) !== edit.tick) return false;
	if (edit.type === 'delete-point') keys?.splice(keys.indexOf(key), 1);
	else if (position) receivePoint(cutscene, { kind: 'key', key }, key.t, position, true);
	return true;
}

const number = (str: string) => parseFloat(parseFloat(str.slice(0, -1)).toFixed(1));
const isInteger = (v: string) => /^[0-9]+$/.test(v);

export default {
	name: 'cutscene',
	builtin: true,
	fn: (args) => {
		switch (args[2]) {
		case 'open':
			if (!isInteger(args[3] ?? '')) throw new Error('Invalid cutscene id');
			return commandFormat(args, { type: 'open', id: Number(args[3]) }, false);
		case 'create':
			return commandFormat(args, { type: args[2] });
		case 'add-point':
			return commandFormat(args, {
				type: args[2],
				coordinates: { point: [3, 4, 5].map((i) => number(args[i])), rotation: [6, 7].map((i) => number(args[i])) },
			}, false);
		case 'delete-point':
		case 'move-point':
		case 'delete-actor-point':
		case 'move-actor-point': {
			// <cutscene> [<actor>] <key number> <tick>, then x y z rx ry to move
			const a = args[2].includes('actor') ? 1 : 0;
			const n = args.slice(3, 6 + a);
			if (n.length !== 3 + a || !n.every(isInteger) || Number(n.at(-2)) < 1) throw new Error('Invalid cutscene point');
			const edit = { type: args[2].replace('-actor', ''), id: Number(n[0]), ...(a ? { actor: Number(n[1]) } : {}), index: Number(n.at(-2)), tick: Number(n.at(-1)) };
			if (edit.type === 'delete-point') return commandFormat(args, edit, false);
			const v = args.slice(6 + a, 11 + a).map(number);
			if (v.length !== 5 || !v.every(Number.isFinite)) throw new Error('Invalid cutscene point');
			return commandFormat(args, { ...edit, coordinates: { point: v.slice(0, 3), rotation: v.slice(3) } }, false);
		}
		default:
			return commandFormat(args, { error: 'command not exist' });
		}
	}
} as shellModel;
