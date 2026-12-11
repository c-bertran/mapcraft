import { describe, expect, it } from 'vitest';
import type { Advancement } from '../../core/mapFile.ts';
import { buildTabs, childrenOf, descendants, liftChildren, newDetector, newProgress, nextId, parentChoices, readText, removeBranch, reparent, writeText } from './ops.ts';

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

describe('ids and creation', () => {
	it('takes max + 1', () => {
		expect(nextId([])).toBe(1);
		expect(nextId(sample())).toBe(10);
	});
	it('creates with the documented defaults', () => {
		const p = newProgress([], 'Le phare');
		expect(p.display).toMatchObject({ icon: 'minecraft:book', title: 'Le phare', description: '', frame: 'task' });
		expect(p.criteria).toEqual([{ name: 'start', trigger: 'impossible' }]);
		expect(newDetector([], 'x', 'consume_item').criteria).toEqual([{ name: 'when', trigger: 'consume_item' }]);
	});
});

describe('tree', () => {
	it('descendants at any depth', () => {
		expect(descendants(sample(), 1).sort()).toEqual([2, 3, 4]);
		expect(descendants(sample(), 3)).toEqual([]);
	});
	it('builds tabs in list order', () => {
		const tabs = buildTabs(sample());
		expect(tabs.map((t) => t.adv.id)).toEqual([1, 5]);
		expect(tabs[0].children.map((c) => c.adv.id)).toEqual([2, 4]);
		expect(tabs[0].children[0].children.map((c) => c.adv.id)).toEqual([3]);
	});
	it('does not loop on a cycle', () => {
		const l = sample();
		(l[0] as { parent?: number }).parent = 3;
		expect(buildTabs(l).map((t) => t.adv.id)).toEqual([5]);
	});
});

describe('reparent', () => {
	it('moves a node and drops its background', () => {
		const l = sample();
		(l[4] as ReturnType<typeof newProgress>).display.background = 'minecraft:gui/advancements/backgrounds/stone';
		expect(reparent(l, 5, 4)).toBe(true);
		expect(l[4]).toMatchObject({ parent: 4 });
		expect((l[4] as ReturnType<typeof newProgress>).display.background).toBeUndefined();
	});
	it('refuses itself, a descendant, a detector and a missing parent', () => {
		const l = sample();
		expect(reparent(l, 1, 1)).toBe(false);
		expect(reparent(l, 1, 3)).toBe(false);
		expect(reparent(l, 2, 9)).toBe(false);
		expect(reparent(l, 2, 77)).toBe(false);
		expect(reparent(l, 9, 1)).toBe(false);
		expect((l[0] as { parent?: number }).parent).toBeUndefined();
	});
	it('makes a root with undefined, and offers the right parents', () => {
		const l = sample();
		expect(reparent(l, 2, undefined)).toBe(true);
		expect('parent' in l[1]).toBe(false);
		expect(parentChoices(sample(), 2).map((p) => p.id)).toEqual([1, 4, 5]);
	});
});

describe('delete', () => {
	it('removes the branch', () => {
		expect(removeBranch(sample(), 2).map((a) => a.id)).toEqual([1, 4, 5, 9]);
		expect(childrenOf(sample(), 1)).toBe(2);
	});
	it('lifts the children to the parent', () => {
		const l = liftChildren(sample(), 2);
		expect(l.map((a) => a.id)).toEqual([1, 3, 4, 5, 9]);
		expect(l[1]).toMatchObject({ id: 3, parent: 1 });
	});
	it('lifts the children of a root into roots', () => {
		const l = liftChildren(sample(), 1);
		expect(buildTabs(l).map((t) => t.adv.id)).toEqual([2, 4, 5]);
	});
});

describe('styled text', () => {
	it('keeps a plain string when no style is set', () => {
		expect(writeText({ text: 'Hi' })).toBe('Hi');
		expect(writeText({ text: 'Hi', color: '', bold: false })).toBe('Hi');
	});
	it('writes only what is set', () => {
		expect(writeText({ text: 'Hi', color: 'gold', italic: true, bold: false })).toEqual({ text: 'Hi', color: 'gold', italic: true });
	});
	it('reads both shapes', () => {
		expect(readText('Hi')).toEqual({ text: 'Hi' });
		expect(readText({ text: 'Hi', bold: true })).toEqual({ text: 'Hi', bold: true });
	});
});
