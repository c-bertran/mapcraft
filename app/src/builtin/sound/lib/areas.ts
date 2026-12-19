import type { MapData } from '@/app/core/mapFile';
import { norm, pick, type Box } from '../../zone/geometry';

type Area = MapData['sounds']['areas'][number];

// One stable colour per area id, spread around the wheel.
const free = (xs: { id: number }[]) => Math.max(0, ...xs.map((x) => x.id)) + 1;

export const areaColor = (id: number) => `hsl(${(id * 67) % 360} 70% 55%)`;

// What a click at block (x, z) hits: the zone (smallest, or the selected area's first) and the area on it.
export function hitAt(map: Pick<MapData, 'zones'> & { sounds: { areas: Area[] } }, x: number, z: number, selectedArea?: number): { zone?: number; area?: number } {
	const selectedZone = map.sounds.areas.find((a) => a.id === selectedArea)?.zone;
	const zone = pick(map.zones, x, z, selectedZone)?.id;
	if (zone === undefined) return {};
	const on = map.sounds.areas.filter((a) => a.zone === zone);
	return { zone, area: (on.find((a) => a.id === selectedArea) ?? on[0])?.id };
}

// A music area on an existing zone, playing `music` when given.
export function addArea(map: Pick<MapData, 'sounds'>, zone: number, music?: number): number {
	const id = free(map.sounds.areas);
	map.sounds.areas.push({ id, zone, ...(music === undefined ? {} : { music }) });
	return id;
}

// A new zone around `box` (a tall column, so music keeps playing when the player jumps or digs) and an area on it.
export function addZoneArea(map: Pick<MapData, 'zones' | 'sounds'>, box: Box, name: (zoneId: number) => string, music?: number): { zone: number; area: number } {
	const zone = free(map.zones);
	const n = norm(box);
	map.zones.push({ id: zone, name: name(zone), boxes: [{ x1: n.x0, y1: -64, z1: n.z0, x2: n.x1, y2: 319, z2: n.z1 }], detect: 'body', enabled: true });
	return { zone, area: addArea(map, zone, music) };
}
