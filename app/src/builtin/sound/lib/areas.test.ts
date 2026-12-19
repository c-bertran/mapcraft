import { describe, expect, it } from 'vitest';
import { parseMap } from '@/app/core/mapFile';
import { addArea, addZoneArea, areaColor, hitAt } from './areas';

const map = () => parseMap(JSON.stringify({
	version: 2,
	zones: [
		{ id: 1, name: 'Big', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 19, y2: 3, z2: 19 }], detect: 'body', enabled: true },
		{ id: 2, name: 'Small', boxes: [{ x1: 5, y1: 0, z1: 5, x2: 7, y2: 3, z2: 7 }], detect: 'body', enabled: true },
	],
	sounds: { events: [], lists: [], areas: [{ id: 3, zone: 1 }, { id: 4, zone: 1 }] },
}));

describe('hitAt', () => {
	it('finds the smallest zone and its area', () => {
		expect(hitAt(map(), 6, 6)).toEqual({ zone: 2, area: undefined });
		expect(hitAt(map(), 15, 15)).toEqual({ zone: 1, area: 3 });
	});
	it('prefers the selected area of the zone', () => {
		expect(hitAt(map(), 15, 15, 4)).toEqual({ zone: 1, area: 4 });
	});
	it('hits nothing outside', () => {
		expect(hitAt(map(), 50, 50)).toEqual({});
	});
});

describe('adding', () => {
	it('adds an area on an existing zone with the next id', () => {
		const m = map();
		expect(addArea(m, 2, 9)).toBe(5);
		expect(m.sounds.areas.at(-1)).toMatchObject({ id: 5, zone: 2, music: 9 });
	});
	it('adds a zone and an area on it', () => {
		const m = map();
		const r = addZoneArea(m, { x1: 10, y1: 64, z1: 12, x2: 4, y2: 67, z2: 2 }, (id) => `Music ${id}`);
		expect(r).toEqual({ zone: 3, area: 5 });
		expect(m.zones.at(-1)).toMatchObject({ id: 3, name: 'Music 3', boxes: [{ x1: 4, z1: 2, x2: 10, z2: 12 }] });
		expect(m.sounds.areas.at(-1)).toMatchObject({ id: 5, zone: 3 });
	});
});

it('gives each area its own colour', () => {
	expect(areaColor(1)).not.toBe(areaColor(2));
});
