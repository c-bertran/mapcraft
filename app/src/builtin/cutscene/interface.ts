import type { MapData } from '@/app/core/mapFile';

export type transition = 'ease' | 'ease-in' | 'ease-in-out' | 'ease-out' | 'linear';

type Cutscene = MapData['cutscenes'][number];
export type end = Cutscene['end'];

/** A camera key as edited: uid only keys the row in the list, it is not saved. */
export interface cutsceneKey {
	uid: number;
	t: number;
	x: number;
	y: number;
	z: number;
	rx: number;
	ry: number;
	transition: transition;
}

export interface cutsceneInterface {
	id: number;
	name: string;
}

export interface cutscene extends Omit<Cutscene, 'keys'> {
	keys: cutsceneKey[];
}
