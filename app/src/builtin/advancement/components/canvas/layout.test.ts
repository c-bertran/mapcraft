import { describe, expect, it } from 'vitest';
import type { Advancement } from '../../../../core/mapFile.ts';
import { buildTabs, fromVanilla, newProgress, vanillaTabs } from '../../ops.ts';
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

describe('vanilla tabs', () => {
	const raw = (parent?: string) => ({ parent, criteria: { c: { trigger: 'minecraft:tick' } }, display: { icon: { id: 'minecraft:stone' }, title: 'T', description: 'D' } });
	// story/root -> mine_stone -> upgrade_tools, story/root -> smelt_iron; nether/root
	const vanilla = [['nether/root'], ['story/mine_stone', 'story/root'], ['story/root'], ['story/smelt_iron', 'story/root'], ['story/upgrade_tools', 'story/mine_stone']]
		.map(([id, parent], i) => ({ ...fromVanilla([], `minecraft:${id}`, raw(parent && `minecraft:${parent}`), {}), id: -(i + 1) }));
	const mine: Advancement[] = [{ ...fromVanilla([], 'minecraft:story/mine_stone', raw('minecraft:story/root'), {}), id: 7 }, { ...newProgress([], 'x'), id: 8, parent: 7 }];

	it('keeps the game order of the tabs and lays a tab out left to right', () => {
		const tabs = vanillaTabs(vanilla, []);
		expect(tabs.map((t) => t.adv.override?.id)).toEqual(['minecraft:story/root', 'minecraft:nether/root']);
		expect(layout(tabs[0])).toEqual(new Map([[-5, { x: 2 * 56, y: 0 }], [-2, { x: 56, y: 0 }], [-4, { x: 56, y: 30 }], [-3, { x: 0, y: 15 }]]));
	});
	it('swaps an overridden node for the map one, with the map children under it', () => {
		const p = layout(vanillaTabs(vanilla, mine)[0]);
		expect([...p.keys()].sort()).toEqual([-3, -4, -5, 7, 8].sort());
		expect(p.get(7)!.x).toBe(56);
		expect(p.get(8)).toEqual({ x: 2 * 56, y: 30 });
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
