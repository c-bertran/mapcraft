import type { MapData } from '@/app/core/mapFile';
import { nextId, norm, type Box } from '../../zone/geometry';
// One stable colour per area id, spread around the wheel; grey for a zone without an area.
export const areaColor = (id?: number) => (id === undefined ? 'var(--text-faint)' : `hsl(${(id * 67) % 360} 70% 55%)`);
// The area shown on a zone: the selected one if it is there, else the zone's first.
export const areaOn = (areas: MapData['sounds']['areas'], zone?: number, selected?: number) => (areas.find((a) => a.id === selected && a.zone === zone) ?? areas.find((a) => a.zone === zone))?.id;
export function addArea(map: Pick<MapData, 'sounds'>, zone: number, music?: number): number {
	const id = Math.max(0, ...map.sounds.areas.map((a) => a.id)) + 1;
	map.sounds.areas.push({ id, zone, ...(music === undefined ? {} : { music }) });
	return id;
}
// A new zone around `box` (a tall column, so music keeps playing when the player jumps or digs) and an area on it.
export function addZoneArea(map: Pick<MapData, 'zones' | 'sounds'>, box: Box, name: (zoneId: number) => string, music?: number): { zone: number; area: number } {
	const zone = nextId(map.zones);
	const n = norm(box);
	map.zones.push({ id: zone, name: name(zone), boxes: [{ x1: n.x0, y1: -64, z1: n.z0, x2: n.x1, y2: 319, z2: n.z1 }], detect: 'body', enabled: true });
	return { zone, area: addArea(map, zone, music) };
}
