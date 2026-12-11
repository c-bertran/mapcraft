import type { MapData } from '@/app/core/mapFile';

export type Zone = MapData['zones'][number];
export type Box = Zone['boxes'][number];

/** Boxes are inclusive in blocks and their corners come in any order: this gives min and max per axis. */
export const norm = (b: Box) => ({ x0: Math.min(b.x1, b.x2), x1: Math.max(b.x1, b.x2), y0: Math.min(b.y1, b.y2), y1: Math.max(b.y1, b.y2), z0: Math.min(b.z1, b.z2), z1: Math.max(b.z1, b.z2) });
export const size = (b: Box) => { const n = norm(b); return [n.x1 - n.x0 + 1, n.y1 - n.y0 + 1, n.z1 - n.z0 + 1]; };

/** A box of 8 x 4 x 8 blocks whose corner block is the one at (x, y, z). */
export const newBox = (x: number, y: number, z: number): Box => ({ x1: x, y1: y, z1: z, x2: x + 7, y2: y + 3, z2: z + 7 });

/** The same boxes shifted in the horizontal plane. */
export const shift = (boxes: Box[], dx: number, dz: number): Box[] => boxes.map((b) => ({ ...b, x1: b.x1 + dx, x2: b.x2 + dx, z1: b.z1 + dz, z2: b.z2 + dz }));

/** The corner of the box that is at the highest x and z moves to block (x, z); it never goes below the opposite corner. */
export function resize(b: Box, x: number, z: number): Box {
	const n = norm(b);
	return { ...b, x1: n.x0, x2: Math.max(n.x0, x), z1: n.z0, z2: Math.max(n.z0, z) };
}

/** The same box moved up or down. */
export const lift = (b: Box, dy: number): Box => ({ ...b, y1: b.y1 + dy, y2: b.y2 + dy });

/**
 * Corner `i` of `corners(b)` dragged to world point `p`: on the x and z axes, or on y only. Each moved side snaps to the
 * nearest block edge and stops at one block from the opposite side. The box comes back with its corners in order.
 */
export function moveCorner(b: Box, i: number, p: number[], axes: 'xz' | 'y'): Box {
	const n = norm(b), side = (lo: number, hi: number, far: boolean, v: number) => far ? [lo, Math.max(lo, Math.round(v) - 1)] : [Math.min(hi, Math.round(v)), hi];
	const [x0, x1] = axes === 'xz' ? side(n.x0, n.x1, !!(i & 1), p[0]) : [n.x0, n.x1];
	const [z0, z1] = axes === 'xz' ? side(n.z0, n.z1, !!(i & 2), p[2]) : [n.z0, n.z1];
	const [y0, y1] = axes === 'y' ? side(n.y0, n.y1, !!(i & 4), p[1]) : [n.y0, n.y1];
	return { x1: x0, y1: y0, z1: z0, x2: x1, y2: y1, z2: z1 };
}

/** Centre of the bottom face, in world units: the handle that moves the box. */
export const base = (b: Box) => { const n = norm(b); return [(n.x0 + n.x1 + 1) / 2, n.y0, (n.z0 + n.z1 + 1) / 2]; };

/** Block under a world point. */
export const block = (v: number) => Math.floor(v);

/** Footprint of a box in world units, as SVG `<rect>` attributes (the far edge is the end of the last block). */
export const rect = (b: Box) => { const n = norm(b); return { x: n.x0, y: n.z0, width: n.x1 - n.x0 + 1, height: n.z1 - n.z0 + 1 }; };

/** The 8 corners of a box, in world units. */
export function corners(b: Box): number[][] {
	const n = norm(b), xs = [n.x0, n.x1 + 1], ys = [n.y0, n.y1 + 1], zs = [n.z0, n.z1 + 1];
	return ys.flatMap((y) => zs.flatMap((z) => xs.map((x) => [x, y, z])));
}
/** Index pairs into `corners` forming the 12 edges. */
export const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/** Chunks under every box plus a one chunk margin, at most `cap` of them (relief of a huge zone stays affordable). */
export function chunksOf(zones: Zone[], cap = 400): number[][] {
	const seen = new Set<string>(), out: number[][] = [];
	for (const z of zones) for (const b of z.boxes) {
		const n = norm(b);
		for (let cz = (n.z0 >> 4) - 1; cz <= (n.z1 >> 4) + 1; cz++) for (let cx = (n.x0 >> 4) - 1; cx <= (n.x1 >> 4) + 1; cx++) {
			const key = `${cx},${cz}`;
			if (seen.has(key) || out.length >= cap) continue;
			seen.add(key); out.push([cx, cz]);
		}
	}
	return out;
}

/** Zone under block (x, z): the selected one first, then the one with the smallest footprint. */
export function pick(zones: Zone[], x: number, z: number, selected?: number): Zone | undefined {
	const hits = zones.filter((zone) => zone.boxes.some((b) => { const n = norm(b); return x >= n.x0 && x <= n.x1 && z >= n.z0 && z <= n.z1; }));
	const area = (zone: Zone) => Math.min(...zone.boxes.map((b) => { const s = size(b); return s[0] * s[2]; }));
	return hits.find((zone) => zone.id === selected) ?? hits.sort((a, b) => area(a) - area(b))[0];
}

/** Same pick on screen: each zone gives the projected corners of its boxes (undefined when a corner is not visible). */
export function pickScreen(projected: { id: number; points: (number[] | undefined)[] }[], x: number, y: number, selected?: number): number | undefined {
	const hits = projected.flatMap(({ id, points }) => {
		if (points.some((p) => !p)) return [];
		const xs = points.map((p) => p![0]), ys = points.map((p) => p![1]);
		const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
		return x >= x0 && x <= x1 && y >= y0 && y <= y1 ? [{ id, area: (x1 - x0) * (y1 - y0) }] : [];
	});
	return hits.find((h) => h.id === selected)?.id ?? hits.sort((a, b) => a.area - b.area)[0]?.id;
}

/** Name or id contains the query (case insensitive). */
export const matches = (z: Zone, q: string) => !q.trim() || z.name.toLowerCase().includes(q.trim().toLowerCase()) || String(z.id) === q.trim().replace(/^#/, '');

export const nextId = (zones: Zone[]) => Math.max(0, ...zones.map((z) => z.id)) + 1;
