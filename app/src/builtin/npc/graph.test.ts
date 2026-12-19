import { describe, expect, it } from 'vitest';
import { addLine, connect, layout, place, toGraph, unlink } from './graph';
import { newNpc, type Line, type Npc } from './logic';

const line = (id: number, o: Partial<Line> = {}): Line => ({ id, speaker: 'npc', text: `t${id}`, choices: [], effects: [], ...o });
const choice = (next?: number) => ({ text: 'c', ...(next === undefined ? {} : { next }), effects: [] });

function npc(): Npc {
	const n = newNpc(1, 'A', [0, 0, 0]);
	n.lines = [line(1, { choices: [choice(2), choice()], next: 3 }), line(2, { next: 3 }), line(3), line(4)];
	n.entries = [{ when: { flag: 'f', op: 'eq', value: 1 }, line: 2 }, { line: 1 }];
	return n;
}

describe('npc dialogue graph', () => {
	it('lays the lines out in columns by distance from the start, the unreachable ones last', () => {
		const at = layout(npc());
		expect(at.get('start')).toEqual({ x: 0, y: 0 });
		expect(at.get('l2')).toEqual({ x: 300, y: 0 });
		expect(at.get('l1')!.x).toBe(300);
		expect(at.get('l1')!.y).toBeGreaterThan(0);
		expect(at.get('l3')!.x).toBe(600);
		expect(at.get('l4')!.x).toBe(900);
	});
	it('keeps the stored positions', () => {
		const n = npc();
		n.start = { x: -50, y: 10 };
		n.lines[2].x = 5;
		n.lines[2].y = 6;
		const at = layout(n);
		expect(at.get('start')).toEqual({ x: -50, y: 10 });
		expect(at.get('l3')).toEqual({ x: 5, y: 6 });
	});
	it('draws an edge per entry, linked choice and next, not to missing lines', () => {
		const n = npc();
		n.lines[3].next = 99;
		expect(toGraph(n).edges.map((e) => [e.id, e.source, e.sourceHandle, e.target, e.class])).toEqual([
			['e:0', 'start', 'e0', 'l2', 'entry'],
			['e:1', 'start', 'e1', 'l1', 'entry'],
			['c:1:0', 'l1', 'c0', 'l2', 'choice'],
			['n:1', 'l1', 'next', 'l3', 'next alt'],
			['n:2', 'l2', 'next', 'l3', 'next'],
		]);
		expect(toGraph(n).nodes.map((x) => x.id)).toEqual(['start', 'l1', 'l2', 'l3', 'l4']);
	});
	it('connects each port kind, and refuses links to nothing or to the same line', () => {
		const n = npc();
		expect(connect(n, 'start', 'e0', 'l4', 'x')).toBe(true);
		expect(connect(n, 'start', 'e+', 'l3', 'x')).toBe(true);
		expect(n.entries.map((e) => e.line)).toEqual([4, 1, 3]);
		expect(connect(n, 'l1', 'c1', 'l4', 'x')).toBe(true);
		expect(connect(n, 'l2', 'next', 'l1', 'x')).toBe(true);
		expect(connect(n, 'l3', 'c+', 'l1', 'New')).toBe(true);
		expect(n.lines[0].choices[1].next).toBe(4);
		expect(n.lines[1].next).toBe(1);
		expect(n.lines[2].choices).toEqual([{ text: 'New', next: 1, effects: [] }]);
		expect(connect(n, 'l1', 'next', 'l1', 'x')).toBe(false);
		expect(connect(n, 'l1', 'next', 'start', 'x')).toBe(false);
		expect(connect(n, 'l1', 'next', 'l9', 'x')).toBe(false);
		expect(connect(n, 'l1', 'c7', 'l2', 'x')).toBe(false);
		expect(connect(n, 'start', 'e9', 'l2', 'x')).toBe(false);
	});
	it('unlinks: an entry goes away, a choice or next ends the talk', () => {
		const n = npc();
		unlink(n, 'e:0');
		unlink(n, 'c:1:0');
		unlink(n, 'n:1');
		expect(n.entries).toEqual([{ line: 1 }]);
		expect(n.lines[0].choices[0]).toEqual({ text: 'c', effects: [] });
		expect('next' in n.lines[0]).toBe(false);
	});
	it('adds a line where it was dropped, linked from the port, and stores the drawn positions', () => {
		const n = npc();
		const l = addLine(n, 'Hi', { x: 10.4, y: 20.6 }, { source: 'l4', handle: 'c+' }, 'Ok');
		expect(l).toMatchObject({ id: 5, x: 10, y: 21, text: 'Hi', speaker: 'npc' });
		expect(n.lines[3].choices).toEqual([{ text: 'Ok', next: 5, effects: [] }]);
		place(n, [['start', { x: 1.2, y: 2.7 }], ['l1', { x: 3, y: 4 }], ['l42', { x: 0, y: 0 }]]);
		expect(n.start).toEqual({ x: 1, y: 3 });
		expect(n.lines[0]).toMatchObject({ x: 3, y: 4 });
	});
});
