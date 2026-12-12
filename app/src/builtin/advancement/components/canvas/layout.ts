import type { TabNode } from '../../ops';

export const COL = 56;
export const ROW = 30;
export const SIZE = 26;

export interface Place { x: number, y: number }

// Like the game: root on the left, children to the right, siblings stacked, a parent centred on its children.
export function layout(root: TabNode): Map<number, Place> {
	const out = new Map<number, Place>();
	let row = 0;
	const place = (n: TabNode, depth: number): number => {
		const ys = n.children.map((c) => place(c, depth + 1));
		const y = ys.length ? (ys[0] + ys[ys.length - 1]) / 2 : row++;
		out.set(n.adv.id, { x: depth * COL, y: y * ROW });
		return y;
	};
	place(root, 0);
	return out;
}

export function dropTarget(places: Map<number, Place>, self: number, at: Place): number | undefined {
	const cx = at.x + SIZE / 2;
	const cy = at.y + SIZE / 2;
	for (const [id, p] of places) {
		if (id !== self && cx >= p.x && cx <= p.x + SIZE && cy >= p.y && cy <= p.y + SIZE) return id;
	}
}
