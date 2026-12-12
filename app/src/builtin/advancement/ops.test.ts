import { describe, expect, it } from 'vitest';
import type { Advancement } from '../../core/mapFile.ts';
import { buildTabs, childrenOf, descendants, liftChildren, newDetector, newProgress, nextId, parentChoices, readText, removeBranch, reparent, writeText } from './ops.ts';

type P = ReturnType<typeof newProgress>;

// 1 -> 2 -> 3, 1 -> 4, 5 root, 9 detector
const sample = (): Advancement[] => {
	const l: Advancement[] = [newProgress([], 'a')];
	l.push({ ...newProgress(l, 'b'), parent: 1 });
	l.push({ ...newProgress(l, 'c'), parent: 2 });
	l.push({ ...newProgress(l, 'd'), parent: 1 });
	l.push(newProgress(l, 'e'));
	l.push({ ...newDetector(l, 'x', 'tick'), id: 9 });
	return l;
};
const rootIds = (l: Advancement[]) => buildTabs(l).map((t) => t.adv.id);

describe('creation', () => {
	it('takes max + 1 and the documented defaults', () => {
		expect(nextId([])).toBe(1);
		expect(nextId(sample())).toBe(10);
		expect(newProgress([], 'Le phare').display).toMatchObject({ icon: 'minecraft:book', title: 'Le phare', description: '', frame: 'task' });
		expect(newProgress([], 'x').criteria).toEqual([{ name: 'start', trigger: 'impossible' }]);
		expect(newDetector([], 'x', 'consume_item').criteria).toEqual([{ name: 'when', trigger: 'consume_item' }]);
	});
});

describe('tree', () => {
	it('finds descendants at any depth and builds tabs in list order', () => {
		expect(descendants(sample(), 1).sort()).toEqual([2, 3, 4]);
		expect(descendants(sample(), 3)).toEqual([]);
		const tabs = buildTabs(sample());
		expect(tabs.map((t) => t.adv.id)).toEqual([1, 5]);
		expect(tabs[0].children.map((c) => c.adv.id)).toEqual([2, 4]);
		expect(tabs[0].children[0].children.map((c) => c.adv.id)).toEqual([3]);
	});
	it('does not loop on a cycle', () => {
		const l = sample();
		(l[0] as P).parent = 3;
		expect(rootIds(l)).toEqual([5]);
	});
});

describe('reparent', () => {
	it('moves a node and drops its background', () => {
		const l = sample();
		(l[4] as P).display.background = 'minecraft:gui/advancements/backgrounds/stone';
		expect(reparent(l, 5, 4)).toBe(true);
		expect(l[4]).toMatchObject({ parent: 4 });
		expect((l[4] as P).display.background).toBeUndefined();
	});
	it.each([[1, 1], [1, 3], [2, 9], [2, 77], [9, 1]])('refuses %i under %i', (id, parent) => {
		expect(reparent(sample(), id, parent)).toBe(false);
	});
	it('makes a root with undefined, and offers the right parents', () => {
		const l = sample();
		expect(reparent(l, 2, undefined)).toBe(true);
		expect('parent' in l[1]).toBe(false);
		expect(parentChoices(sample(), 2).map((p) => p.id)).toEqual([1, 4, 5]);
	});
});

describe('delete', () => {
	it('removes the branch or lifts the children', () => {
		expect(removeBranch(sample(), 2).map((a) => a.id)).toEqual([1, 4, 5, 9]);
		expect(childrenOf(sample(), 1)).toBe(2);
		const lifted = liftChildren(sample(), 2);
		expect(lifted.map((a) => a.id)).toEqual([1, 3, 4, 5, 9]);
		expect(lifted[1]).toMatchObject({ id: 3, parent: 1 });
		expect(rootIds(liftChildren(sample(), 1))).toEqual([2, 4, 5]);
	});
});

describe('styled text', () => {
	it('writes only what is set, a plain string when no style', () => {
		expect(writeText({ text: 'Hi', color: '', bold: false })).toBe('Hi');
		expect(writeText({ text: 'Hi', color: 'gold', italic: true, bold: false })).toEqual({ text: 'Hi', color: 'gold', italic: true });
	});
	it('reads both shapes', () => {
		expect(readText('Hi')).toEqual({ text: 'Hi' });
		expect(readText({ text: 'Hi', bold: true })).toEqual({ text: 'Hi', bold: true });
	});
});
