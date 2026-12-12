import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import type { Actor, Cutscene } from './interface';

export const framesOf = (cutscene: Cutscene) => cutscene.camera.keys.length ? frames(cutscene) : [];

export function actorPath(actor: Actor) {
	if (actor.keys.length < 2) return [];
	const ks = prepare(actor.keys);
	const first = Math.round(ks[0].t * 20);
	const last = Math.round(ks.at(-1)!.t * 20);
	return Array.from({ length: last - first + 1 }, (_, i) => sample(ks, (first + i) / 20, false));
}

export function actorPose(actor: Actor, time: number) {
	const live = actor.keys.length && time >= (actor.from ?? 0) && time <= (typeof actor.to === 'number' ? actor.to : Infinity);
	return live ? sample(prepare(actor.keys), time, false) : undefined;
}

export function shotsOf<T>(cutscene: Cutscene, map: (pose: ReturnType<typeof sample>) => T) {
	const cuts = new Set(cutscene.camera.keys.filter((k) => k.cut).map((k) => Math.round(k.t * 20)));
	const shots: T[][] = [[]];
	framesOf(cutscene).forEach((pose, i) => {
		if (cuts.has(i) && i) shots.push([]);
		shots.at(-1)!.push(map(pose));
	});
	return shots;
}
