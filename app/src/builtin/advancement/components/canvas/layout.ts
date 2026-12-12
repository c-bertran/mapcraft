// Pure auto layout of one tab, after the game's: root on the left, children to the right, siblings stacked, a parent centred on its children.
import type { TabNode } from '../../ops';

export const COL = 56; // px between two depths (vanilla spacing is 28 per unit, doubled here so the connecting lines show)
export const ROW = 30; // px between two siblings
export const SIZE = 26; // frame sprite size

export interface Place { x: number, y: number }

/** Position (px, top-left of the frame) of every advancement of the tree. */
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

/** Id of the node whose frame holds the centre of the frame at `at` (not `self`), if any. */
export function dropTarget(places: Map<number, Place>, self: number, at: Place): number | undefined {
	const cx = at.x + SIZE / 2, cy = at.y + SIZE / 2;
	for (const [id, p] of places) if (id !== self && cx >= p.x && cx <= p.x + SIZE && cy >= p.y && cy <= p.y + SIZE) return id;
}
