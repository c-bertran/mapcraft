import { frames } from '@/app/core/gen/cutscene';
import { chunksNear } from '@/app/core/world/scene';
import type { Cutscene } from './interface';
import { actorPath } from './paths';

const CORRIDOR = 48;

export function corridor(cutscene: Cutscene): number[][] {
	const points = [...cutscene.camera.keys, ...cutscene.actors.flatMap((actor) => actor.keys)].map((key) => [key.x, key.z]);
	if (cutscene.camera.keys.length) points.push(...frames(cutscene).map((pose) => [pose[0], pose[2]]));
	for (const actor of cutscene.actors) points.push(...actorPath(actor).map((p) => [p[0], p[2]]));
	return chunksNear(points, CORRIDOR);
}
