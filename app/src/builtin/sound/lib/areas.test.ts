import { expect, it } from 'vitest';
import { parseMap } from '@/app/core/mapFile';
import { addArea, addZoneArea, areaColor, areaOn } from './areas';

const map = () => parseMap(JSON.stringify({
	version: 2,
	zones: [
		{ id: 1, name: 'Big', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 19, y2: 3, z2: 19 }], detect: 'body', enabled: true },
		{ id: 2, name: 'Small', boxes: [{ x1: 5, y1: 0, z1: 5, x2: 7, y2: 3, z2: 7 }], detect: 'body', enabled: true },
	],
	sounds: { events: [], lists: [], areas: [{ id: 3, zone: 1 }, { id: 4, zone: 1 }] },
}));

it('areaOn prefers the selected area of the zone, else the first', () => {
	const { areas } = map().sounds;
	expect([areaOn(areas, 1), areaOn(areas, 1, 4), areaOn(areas, 1, 9), areaOn(areas, 2), areaOn(areas, undefined)]).toEqual([3, 4, 3, undefined, undefined]);
});

it('adds an area on an existing zone with the next id', () => {
	const m = map();
	expect(addArea(m, 2, 9)).toBe(5);
	expect(m.sounds.areas.at(-1)).toMatchObject({ id: 5, zone: 2, music: 9 });
});

it('adds a tall zone and an area on it', () => {
	const m = map();
	expect(addZoneArea(m, { x1: 10, y1: 64, z1: 12, x2: 4, y2: 67, z2: 2 }, (id) => `Music ${id}`)).toEqual({ zone: 3, area: 5 });
	expect(m.zones.at(-1)).toMatchObject({ id: 3, name: 'Music 3', boxes: [{ x1: 4, y1: -64, z1: 2, x2: 10, y2: 319, z2: 12 }] });
	expect(m.sounds.areas.at(-1)).toMatchObject({ id: 5, zone: 3 });
});

it('gives each area its own colour, grey without one', () => {
	expect(areaColor(1)).not.toBe(areaColor(2));
	expect(areaColor()).toBe('var(--text-faint)');
});
