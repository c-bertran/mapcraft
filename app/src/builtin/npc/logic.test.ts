import { expect, it } from 'vitest';
import type { MapData } from '@/app/core/mapFile';
import { move, newEffect, newNpc, nextId, removeLine, removeNpc, type Refs } from './logic';

const line = (id: number, next?: number, choiceNext?: number) => ({ id, speaker: 'npc' as const, text: 't', next, choices: [{ text: 'c', next: choiceNext, effects: [] }], effects: [] });

it('removeLine cleans entries, next and choice next', () => {
	const n = newNpc(1, 'A', [0, 0, 0]);
	n.lines = [line(1, 2, 2), line(2, 1)];
	n.entries = [{ line: 2 }, { line: 1 }];
	removeLine(n, 2);
	expect(n.lines.map((l) => l.id)).toEqual([1]);
	expect(n.entries).toEqual([{ line: 1 }]);
	expect(n.lines[0].next).toBeUndefined();
	expect(n.lines[0].choices[0].next).toBeUndefined();
	expect('next' in n.lines[0]).toBe(false);
});

it('removeNpc unbinds cutscene actors', () => {
	const map = { npcs: [newNpc(1, 'A', [0, 0, 0]), newNpc(2, 'B', [0, 0, 0])], cutscenes: [{ actors: [{ npc: 1 }, { npc: 2 }] }] } as unknown as MapData;
	removeNpc(map, 1);
	expect(map.npcs?.map((n) => n.id)).toEqual([2]);
	expect(map.cutscenes[0].actors).toEqual([{}, { npc: 2 }]);
});

it('nextId, move and newEffect', () => {
	expect(nextId([])).toBe(1);
	expect(nextId([{ id: 3 }, { id: 1 }])).toBe(4);
	const a = [1, 2, 3];
	move(a, 0, -1);
	move(a, 0, 1);
	expect(a).toEqual([2, 1, 3]);
	const refs: Refs = { flags: ['met'], flows: [], cutscenes: [{ id: 5, name: 'c' }] };
	expect(newEffect('flag', refs)).toEqual({ type: 'flag', flag: 'met', op: 'set', value: 1 });
	expect(newEffect('flow', refs)).toBeUndefined();
	expect(newEffect('cutscene', refs)).toEqual({ type: 'cutscene', cutscene: 5 });
});
