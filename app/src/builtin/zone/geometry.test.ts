import { expect, it } from 'vitest';
import { chunksOf, corners, matches, newBox, pick, pickScreen, resize, shift, size, type Zone } from './geometry';

const zone = (id: number, x1: number, z1: number, x2: number, z2: number, name = `z${id}`): Zone => ({ id, name, detect: 'body', enabled: true, boxes: [{ x1, y1: 60, z1, x2, y2: 64, z2 }] });

it('sizes boxes whatever the corner order', () => {
	expect(size({ x1: 5, y1: 70, z1: 0, x2: 2, y2: 64, z2: 3 })).toEqual([4, 7, 4]);
	expect(corners(newBox(0, 64, 0))).toHaveLength(8);
});

it('shifts every box and resizes by the far corner without inverting', () => {
	expect(shift(zone(1, 0, 0, 3, 3).boxes, 2, -1)[0]).toMatchObject({ x1: 2, x2: 5, z1: -1, z2: 2, y1: 60 });
	expect(resize({ x1: 4, y1: 0, z1: 4, x2: 0, y2: 0, z2: 0 }, 9, 7)).toMatchObject({ x1: 0, x2: 9, z1: 0, z2: 7 });
	expect(resize(zone(1, 2, 2, 5, 5).boxes[0], -3, 0)).toMatchObject({ x1: 2, x2: 2, z1: 2, z2: 2 });
});

it('lists the chunks around the boxes, capped', () => {
	expect(chunksOf([zone(1, 0, 0, 3, 3)])).toHaveLength(9);
	expect(chunksOf([zone(1, 0, 0, 3000, 3000)], 50)).toHaveLength(50);
});

it('picks the selected zone, else the smallest', () => {
	const zones = [zone(1, 0, 0, 20, 20), zone(2, 5, 5, 8, 8)];
	expect(pick(zones, 6, 6)?.id).toBe(2);
	expect(pick(zones, 6, 6, 1)?.id).toBe(1);
	expect(pick(zones, 15, 15)?.id).toBe(1);
	expect(pick(zones, 40, 40)).toBeUndefined();
	const sq = (x: number, y: number, s: number) => [[x, y], [x + s, y], [x, y + s], [x + s, y + s]];
	expect(pickScreen([{ id: 1, points: sq(0, 0, 100) }, { id: 2, points: sq(40, 40, 20) }], 50, 50)).toBe(2);
	expect(pickScreen([{ id: 1, points: [...sq(0, 0, 100), undefined] }], 50, 50)).toBeUndefined();
});

it('searches by name or id', () => {
	expect(matches(zone(12, 0, 0, 1, 1, 'Lighthouse'), 'light')).toBe(true);
	expect(matches(zone(12, 0, 0, 1, 1, 'Lighthouse'), '#12')).toBe(true);
	expect(matches(zone(12, 0, 0, 1, 1, 'Lighthouse'), '1')).toBe(false);
});
