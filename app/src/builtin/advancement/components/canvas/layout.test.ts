import { describe, expect, it } from 'vitest';
import type { Advancement } from '../../../../core/mapFile.ts';
import { buildTabs, newProgress } from '../../ops.ts';
import { dropTarget, layout } from './layout.ts';
import { backgroundPath } from './sprites.ts';

// 1 -> 2 -> 3, 1 -> 4
const tree = () => {
	const l: Advancement[] = [newProgress([], 'a')];
	l.push({ ...newProgress(l, 'b'), parent: 1 });
	l.push({ ...newProgress(l, 'c'), parent: 2 });
	l.push({ ...newProgress(l, 'd'), parent: 1 });
	return buildTabs(l)[0];
};

describe('layout', () => {
	const p = layout(tree());
	it('puts depth in columns, leaves in rows and parents between their children', () => {
		expect(p.get(3)).toEqual({ x: 2 * 56, y: 0 });
		expect(p.get(2)).toEqual({ x: 56, y: 0 });
		expect(p.get(4)).toEqual({ x: 56, y: 30 });
		expect(p.get(1)).toEqual({ x: 0, y: 30 / 2 });
		expect(layout(buildTabs([newProgress([], 'a')])[0]).get(1)).toEqual({ x: 0, y: 0 });
	});
	it('finds the node under the dragged centre, never itself, nothing on the background', () => {
		expect(dropTarget(p, 3, { x: 56 + 2, y: 30 + 2 })).toBe(4);
		expect(dropTarget(p, 4, { x: 56, y: 30 })).toBeUndefined();
		expect(dropTarget(p, 3, { x: 5 * 56, y: 5 * 30 + 26 })).toBeUndefined();
	});
});

describe('backgroundPath', () => {
	it.each([
		['minecraft:gui/advancements/backgrounds/stone', 'advancements/backgrounds/stone.png'],
		['minecraft:textures/gui/advancements/backgrounds/end.png', 'advancements/backgrounds/end.png'],
		['mypack:gui/x', undefined],
		[undefined, undefined]
	])('%s', (id, path) => {
		expect(backgroundPath(id)).toBe(path);
	});
});
