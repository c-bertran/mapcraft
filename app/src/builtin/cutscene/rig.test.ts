import { describe, expect, it } from 'vitest';
import type { MapData } from '@/app/core/mapFile';
import { partErrors, partUsed, renamePart } from './rig';

type Rig = NonNullable<MapData['rigs']>[number];
const rig = (): Rig => ({ id: 1, name: 'r', parts: [{ id: 'body', block: 'minecraft:stone', pivot: [0, 0, 0] }, { id: 'head', parent: 'body', item: 'minecraft:stick', pivot: [0, 1, 0] }] });
const scenes = () => [{ actors: [{ id: 1, rig: 1, bones: [{ t: 0, part: 'head', rx: 0, ry: 0, rz: 0 }], face: { keys: [{ t: 0, part: 'head', model: 'a:b' }], blink: 0, eyes: { part: 'head', open: 'a:b', closed: 'a:c' } } }] }] as unknown as MapData['cutscenes'];

describe('rig parts', () => {
	it('flags the schema rules', () => {
		const r = rig();
		expect(partErrors(r.parts, r.parts[0])).toEqual({});
		r.parts[1].id = 'body'; expect(partErrors(r.parts, r.parts[1]).id).toBe('idDup');
		r.parts[1].id = 'Head'; expect(partErrors(r.parts, r.parts[1]).id).toBe('idBad');
		r.parts[0].parent = 'head'; r.parts[1].id = 'head'; expect(partErrors(r.parts, r.parts[0]).parent).toBe('loop');
		r.parts[0].parent = 'nope'; expect(partErrors(r.parts, r.parts[0]).parent).toBe('parentMissing');
		r.parts[1].model = 'BAD'; expect(partErrors(r.parts, r.parts[1]).model).toBe('modelBad');
	});
	it('renames through children, bones and face', () => {
		const r = rig(), s = scenes();
		expect(partUsed(s, 1, 'head')).toBe(true);
		renamePart(s, r, 'head', 'skull');
		const a = s[0].actors[0];
		expect([a.bones?.[0].part, a.face?.keys[0].part, a.face?.eyes?.part]).toEqual(['skull', 'skull', 'skull']);
		renamePart(s, r, 'body', 'torso'); expect(r.parts[1].parent).toBe('torso');
	});
});
