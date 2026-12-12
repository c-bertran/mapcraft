import type { MapData } from '@/app/core/mapFile';

export type Zone = MapData['zones'][number];
export type Box = Zone['boxes'][number];
type Point = [number, number, number];

// Corners come in any order: min and max per axis, inclusive in blocks.
export const norm = (b: Box) => ({
	x0: Math.min(b.x1, b.x2), x1: Math.max(b.x1, b.x2),
	y0: Math.min(b.y1, b.y2), y1: Math.max(b.y1, b.y2),
	z0: Math.min(b.z1, b.z2), z1: Math.max(b.z1, b.z2),
});

export const size = (b: Box) => {
	const n = norm(b);
	return [n.x1 - n.x0 + 1, n.y1 - n.y0 + 1, n.z1 - n.z0 + 1];
};

export const newBox = (x: number, y: number, z: number): Box => ({ x1: x, y1: y, z1: z, x2: x + 7, y2: y + 3, z2: z + 7 });

export const shift = (boxes: Box[], dx: number, dz: number): Box[] =>
	boxes.map((b) => ({ ...b, x1: b.x1 + dx, x2: b.x2 + dx, z1: b.z1 + dz, z2: b.z2 + dz }));

export function resize(b: Box, x: number, z: number): Box {
	const n = norm(b);
	return { ...b, x1: n.x0, x2: Math.max(n.x0, x), z1: n.z0, z2: Math.max(n.z0, z) };
}

export const lift = (b: Box, dy: number): Box => ({ ...b, y1: b.y1 + dy, y2: b.y2 + dy });

// Corner i of `corners(b)` dragged to p: each moved side snaps to a block edge and keeps at least one block.
// Bit 0 of i is the far x side, bit 1 the far z side, bit 2 the far y side.
export function moveCorner(b: Box, i: number, p: number[], axes: 'xz' | 'y'): Box {
	const n = norm(b);
	const side = (lo: number, hi: number, far: boolean, v: number) => (far ? [lo, Math.max(lo, Math.round(v) - 1)] : [Math.min(hi, Math.round(v)), hi]);
	const [x0, x1] = axes === 'xz' ? side(n.x0, n.x1, !!(i & 1), p[0]) : [n.x0, n.x1];
	const [z0, z1] = axes === 'xz' ? side(n.z0, n.z1, !!(i & 2), p[2]) : [n.z0, n.z1];
	const [y0, y1] = axes === 'y' ? side(n.y0, n.y1, !!(i & 4), p[1]) : [n.y0, n.y1];
	return { x1: x0, y1: y0, z1: z0, x2: x1, y2: y1, z2: z1 };
}

export const base = (b: Box): Point => {
	const n = norm(b);
	return [(n.x0 + n.x1 + 1) / 2, n.y0, (n.z0 + n.z1 + 1) / 2];
};

export const block = (v: number) => Math.floor(v);

export const rect = (b: Box) => {
	const n = norm(b);
	return { x: n.x0, y: n.z0, width: n.x1 - n.x0 + 1, height: n.z1 - n.z0 + 1 };
};

export function corners(b: Box): Point[] {
	const n = norm(b);
	const [xs, ys, zs] = [[n.x0, n.x1 + 1], [n.y0, n.y1 + 1], [n.z0, n.z1 + 1]];
	return ys.flatMap((y) => zs.flatMap((z) => xs.map((x): Point => [x, y, z])));
}

export const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// Chunks under every box plus a one chunk margin, at most `cap` of them.
export function chunksOf(zones: Zone[], cap = 400): number[][] {
	const seen = new Set<string>();
	const out: number[][] = [];
	for (const b of zones.flatMap((z) => z.boxes)) {
		const n = norm(b);
		for (let cz = (n.z0 >> 4) - 1; cz <= (n.z1 >> 4) + 1; cz++) {
			for (let cx = (n.x0 >> 4) - 1; cx <= (n.x1 >> 4) + 1; cx++) {
				const key = `${cx},${cz}`;
				if (seen.has(key) || out.length >= cap) continue;
				seen.add(key);
				out.push([cx, cz]);
			}
		}
	}
	return out;
}

// The selected zone first, then the smallest footprint.
export function pick(zones: Zone[], x: number, z: number, selected?: number): Zone | undefined {
	const inside = (b: Box) => {
		const n = norm(b);
		return x >= n.x0 && x <= n.x1 && z >= n.z0 && z <= n.z1;
	};
	const area = (zone: Zone) => Math.min(...zone.boxes.map((b) => size(b)[0] * size(b)[2]));
	const hits = zones.filter((zone) => zone.boxes.some(inside));
	return hits.find((zone) => zone.id === selected) ?? hits.sort((a, b) => area(a) - area(b))[0];
}

// Same pick on screen: a zone with a corner out of view (undefined) is skipped.
export function pickScreen(projected: { id: number; points: (number[] | undefined)[] }[], x: number, y: number, selected?: number): number | undefined {
	const hits = projected.flatMap(({ id, points }) => {
		if (points.some((p) => !p)) return [];
		const xs = points.map((p) => p![0]);
		const ys = points.map((p) => p![1]);
		const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
		return x >= x0 && x <= x1 && y >= y0 && y <= y1 ? [{ id, area: (x1 - x0) * (y1 - y0) }] : [];
	});
	return hits.find((h) => h.id === selected)?.id ?? hits.sort((a, b) => a.area - b.area)[0]?.id;
}

export const matches = (z: Zone, q: string) => !q.trim() || z.name.toLowerCase().includes(q.trim().toLowerCase()) || String(z.id) === q.trim().replace(/^#/, '');

export const nextId = (zones: Zone[]) => Math.max(0, ...zones.map((z) => z.id)) + 1;
