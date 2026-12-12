import { describe, expect, it } from 'vitest';
import type { Advancement } from '../../../../core/mapFile.ts';
import { buildTabs, newProgress } from '../../ops.ts';
import { COL, ROW, SIZE, dropTarget, layout } from './layout.ts';
import { backgroundPath } from './paths.ts';

// 1 -> 2 -> 3, 1 -> 4
const tree = () => {
	const l: Advancement[] = [newProgress([], 'a')];
	l.push({ ...newProgress(l, 'b'), parent: 1 });
	l.push({ ...newProgress(l, 'c'), parent: 2 });
	l.push({ ...newProgress(l, 'd'), parent: 1 });
	return buildTabs(l)[0];
};

describe('layout', () => {
	it('puts depth in columns, leaves in rows and parents between their children', () => {
		const p = layout(tree());
		expect(p.get(3)).toEqual({ x: 2 * COL, y: 0 });
		expect(p.get(2)).toEqual({ x: COL, y: 0 });
		expect(p.get(4)).toEqual({ x: COL, y: ROW });
		expect(p.get(1)).toEqual({ x: 0, y: ROW / 2 });
	});
	it('lays out a lone root at the origin', () => {
		expect(layout(buildTabs([newProgress([], 'a')])[0]).get(1)).toEqual({ x: 0, y: 0 });
	});
});

describe('dropTarget', () => {
	const p = layout(tree());
	it('finds the node under the dragged centre, never itself', () => {
		expect(dropTarget(p, 3, { x: COL + 2, y: ROW + 2 })).toBe(4);
		expect(dropTarget(p, 4, { x: COL, y: ROW })).toBeUndefined();
	});
	it('is empty on the background', () => {
		expect(dropTarget(p, 3, { x: 5 * COL, y: 5 * ROW + SIZE })).toBeUndefined();
	});
});

describe('backgroundPath', () => {
	it('reads both stored forms', () => {
		expect(backgroundPath('minecraft:gui/advancements/backgrounds/stone')).toBe('advancements/backgrounds/stone.png');
		expect(backgroundPath('minecraft:textures/gui/advancements/backgrounds/end.png')).toBe('advancements/backgrounds/end.png');
	});
	it('refuses other namespaces and empty', () => {
		expect(backgroundPath('mypack:gui/x')).toBeUndefined();
		expect(backgroundPath(undefined)).toBeUndefined();
	});
});
