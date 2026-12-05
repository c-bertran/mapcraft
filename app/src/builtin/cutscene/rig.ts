import type { MapData } from '@/app/core/mapFile';
import { isModelId } from './timeline';

type Rig = NonNullable<MapData['rigs']>[number];
type RigPart = Rig['parts'][number];
type Scenes = MapData['cutscenes'];

export const PART_ID = /^[a-z0-9_]+$/;
// i18n suffixes (builtin.cutscene.seq.rigErr.<code>) per field of a part row
export type PartErrors = { id?: string, parent?: string, ref?: string, model?: string };

// The schema rules of one rig part, so the dialog can say what blocks the save.
export function partErrors(parts: readonly RigPart[], part: RigPart): PartErrors {
	const errors: PartErrors = {};
	if (!PART_ID.test(part.id)) errors.id = 'idBad';
	else if (parts.some((p) => p !== part && p.id === part.id)) errors.id = 'idDup';
	if (part.parent !== undefined) {
		if (!parts.some((p) => p.id === part.parent)) errors.parent = 'parentMissing';
		else {
			const seen = new Set<string>();
			for (let q: RigPart | undefined = part; q?.parent !== undefined; q = parts.find((r) => r.id === q?.parent)) {
				if (seen.has(q.id)) { errors.parent = 'loop'; break; }
				seen.add(q.id);
			}
		}
	}
	const ref = part.block ?? part.item;
	if (ref === undefined || !isModelId(ref)) errors.ref = 'modelBad';
	if (part.model !== undefined && part.model !== '' && !isModelId(part.model)) errors.model = 'modelBad';
	return errors;
}

const riders = (scenes: Scenes, rigId: number) => scenes.flatMap((c) => c.actors).filter((a) => a.rig === rigId);
export const rigUsers = (scenes: Scenes, rigId: number) => riders(scenes, rigId).length;
// A part named by a bone or a face of an actor cannot go away
export const partUsed = (scenes: Scenes, rigId: number, partId: string) => riders(scenes, rigId).some((a) => a.bones?.some((b) => b.part === partId) || [...(a.face?.keys ?? []), a.face?.eyes, a.face?.lips].some((f) => f?.part === partId));

// Rename a part: children, bones and face entries of the actors using the rig follow.
export function renamePart(scenes: Scenes, rig: Rig, from: string, to: string): void {
	for (const p of rig.parts) if (p.parent === from) p.parent = to;
	for (const a of riders(scenes, rig.id)) {
		for (const b of a.bones ?? []) if (b.part === from) b.part = to;
		for (const f of [...(a.face?.keys ?? []), a.face?.eyes, a.face?.lips]) if (f?.part === from) f.part = to;
	}
}
