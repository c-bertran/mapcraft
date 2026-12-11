import { expect, it } from 'vitest';
import { base, chunksOf, corners, lift, matches, moveCorner, newBox, pick, pickScreen, rect, resize, shift, size, type Zone } from './geometry';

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

it('gives the SVG footprint with width and height attributes', () => {
	expect(rect({ x1: 5, y1: 60, z1: 2, x2: 2, y2: 64, z2: 9 })).toEqual({ x: 2, y: 2, width: 4, height: 8 });
});

it('drags a corner to the nearest block edge, never past the opposite side', () => {
	const b = { x1: 0, y1: 60, z1: 0, x2: 3, y2: 63, z2: 3 }, c = corners(b);
	// corner 7 is the far top corner (4, 64, 4): pulled out by two blocks on x and z, height kept
	expect(c[7]).toEqual([4, 64, 4]);
	expect(moveCorner(b, 7, [6.2, 99, 5.8], 'xz')).toEqual({ x1: 0, y1: 60, z1: 0, x2: 5, y2: 63, z2: 5 });
	// corner 0 is the near bottom corner: on y only, the bottom goes down
	expect(moveCorner(b, 0, [50, 57.4, 50], 'y')).toEqual({ x1: 0, y1: 57, z1: 0, x2: 3, y2: 63, z2: 3 });
	// pushed through the box: one block thick at least
	expect(moveCorner(b, 1, [-8, 0, 0], 'xz')).toMatchObject({ x1: 0, x2: 0 });
	expect(moveCorner(b, 4, [0, 90, 0], 'y')).toMatchObject({ y1: 60, y2: 89 });
	expect(moveCorner(b, 4, [0, 50, 0], 'y')).toMatchObject({ y1: 60, y2: 60 });
});

it('lifts a box and gives the centre of its bottom face', () => {
	expect(lift({ x1: 0, y1: 60, z1: 0, x2: 3, y2: 63, z2: 3 }, -2)).toMatchObject({ y1: 58, y2: 61 });
	expect(base({ x1: 3, y1: 60, z1: 0, x2: 0, y2: 63, z2: 1 })).toEqual([2, 60, 1]);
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
