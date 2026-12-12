import type { MapData } from '@/app/core/mapFile';
import { isModelId } from './timeline';

type Rig = NonNullable<MapData['rigs']>[number];
type RigPart = Rig['parts'][number];
type Scenes = MapData['cutscenes'];

export const PART_ID = /^[a-z0-9_]+$/;

export function partErrors(parts: readonly RigPart[], part: RigPart) {
	const errors: { id?: string, parent?: string, ref?: string, model?: string } = {};
	if (!PART_ID.test(part.id)) errors.id = 'idBad';
	else if (parts.some((p) => p !== part && p.id === part.id)) errors.id = 'idDup';
	if (part.parent !== undefined) {
		if (!parts.some((p) => p.id === part.parent)) {
			errors.parent = 'parentMissing';
		} else {
			const seen = new Set<string>();
			for (let q: RigPart | undefined = part; q?.parent !== undefined; q = parts.find((r) => r.id === q?.parent)) {
				if (seen.has(q.id)) {
					errors.parent = 'loop';
					break;
				}
				seen.add(q.id);
			}
		}
	}
	const ref = part.block ?? part.item;
	if (ref === undefined || !isModelId(ref)) errors.ref = 'modelBad';
	if (part.model && !isModelId(part.model)) errors.model = 'modelBad';
	return errors;
}

const riders = (scenes: Scenes, rigId: number) => scenes.flatMap((c) => c.actors).filter((a) => a.rig === rigId);
const faceParts = (a: Scenes[number]['actors'][number]) => [...a.face?.keys ?? [], a.face?.eyes, a.face?.lips];

export const rigUsers = (scenes: Scenes, rigId: number) => riders(scenes, rigId).length;

export const partUsed = (scenes: Scenes, rigId: number, partId: string) =>
	riders(scenes, rigId).some((a) => a.bones?.some((b) => b.part === partId) || faceParts(a).some((f) => f?.part === partId));

export function renamePart(scenes: Scenes, rig: Rig, from: string, to: string) {
	for (const p of rig.parts) {
		if (p.parent === from) p.parent = to;
	}
	for (const a of riders(scenes, rig.id)) {
		for (const b of a.bones ?? []) {
			if (b.part === from) b.part = to;
		}
		for (const f of faceParts(a)) {
			if (f?.part === from) f.part = to;
		}
	}
}
