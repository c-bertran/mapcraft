// The player model of a skin, for the 3D view: boxes in pixels (1/16 block), feet at the origin, facing +z (south)
// at yaw 0 like an entity. The entity's right side is -x. UVs follow the 64x64 skin layout.

type Box = { at: [number, number, number]; size: [number, number, number]; uv: [number, number]; grow?: number };

const SIDE = 64;

function parts(slim: boolean): Box[] {
	const arm = slim ? 3 : 4;
	const limbs: [Box['uv'], Box['uv'], number][] = [
		[[40, 16], [40, 32], -4 - arm], // right arm, right sleeve
		[[32, 48], [48, 48], 4], // left arm, left sleeve
	];
	return [
		{ at: [-4, 24, -4], size: [8, 8, 8], uv: [0, 0] },
		{ at: [-4, 24, -4], size: [8, 8, 8], uv: [32, 0], grow: 0.5 },
		{ at: [-4, 12, -2], size: [8, 12, 4], uv: [16, 16] },
		{ at: [-4, 12, -2], size: [8, 12, 4], uv: [16, 32], grow: 0.25 },
		...limbs.flatMap(([base, over, x]): Box[] => [
			{ at: [x, 12, -2], size: [arm, 12, 4], uv: base },
			{ at: [x, 12, -2], size: [arm, 12, 4], uv: over, grow: 0.25 },
		]),
		{ at: [-4, 0, -2], size: [4, 12, 4], uv: [0, 16] },
		{ at: [-4, 0, -2], size: [4, 12, 4], uv: [0, 32], grow: 0.25 },
		{ at: [0, 0, -2], size: [4, 12, 4], uv: [16, 48] },
		{ at: [0, 0, -2], size: [4, 12, 4], uv: [0, 48], grow: 0.25 },
	];
}

type Corner = [number, number, number, number, number]; // x y z u v (pixels)

// The six faces of a box: four corners each, the image's top left first, then clockwise as seen from outside.
function faces({ at, size, uv, grow = 0 }: Box): { corners: Corner[]; shade: number }[] {
	const [w, h, d] = size;
	const [u, v] = uv;
	const [x0, y0, z0] = at.map((n) => n - grow);
	const [x1, y1, z1] = [at[0] + w + grow, at[1] + h + grow, at[2] + d + grow];
	const rect = (u0: number, v0: number, rw: number, rh: number, p: [number, number, number][]): Corner[] =>
		[[u0, v0], [u0 + rw, v0], [u0 + rw, v0 + rh], [u0, v0 + rh]].map(([s, t], i) => [...p[i], s, t] as Corner);
	return [
		{ shade: 1, corners: rect(u + d, v, w, d, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]) },
		{ shade: 0.5, corners: rect(u + d + w, v, w, d, [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]]) },
		{ shade: 0.6, corners: rect(u, v + d, d, h, [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]]) },
		{ shade: 0.85, corners: rect(u + d, v + d, w, h, [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]]) },
		{ shade: 0.6, corners: rect(u + d + w, v + d, d, h, [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]]) },
		{ shade: 0.75, corners: rect(u + 2 * d + w, v + d, w, h, [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]]) },
	];
}

const cache = new Map<boolean, { corners: Corner[]; shade: number }[]>();

/**
 * The vertices of a player standing at x y z (block units) and turned by `yaw` (degrees, 0 south, 90 west):
 * 6 floats each (x y z u v shade), 4 per quad, u v in 0..1.
 */
export function playerVertices(slim: boolean, x: number, y: number, z: number, yaw: number): Float32Array {
	let quads = cache.get(slim);
	if (!quads) {
		quads = parts(slim).flatMap(faces);
		cache.set(slim, quads);
	}
	const c = Math.cos((yaw * Math.PI) / 180);
	const s = Math.sin((yaw * Math.PI) / 180);
	const out = new Float32Array(quads.length * 24);
	let o = 0;
	for (const q of quads) {
		for (const [px, py, pz, u, v] of q.corners) {
			out.set([x + (px * c - pz * s) / 16, y + py / 16, z + (px * s + pz * c) / 16, u / SIDE, v / SIDE, q.shade], o);
			o += 6;
		}
	}
	return out;
}

/** A 64x32 skin (before 1.8) as 64x64: the left arm and leg reuse the right ones. */
export function squareSkin(width: number, height: number, rgba: Uint8Array): Uint8Array {
	if (width !== SIDE) throw new Error(`A skin is ${SIDE} pixels wide, not ${width}`);
	if (height === SIDE) return rgba;
	if (height !== 32) throw new Error(`A skin is 64 or 32 pixels high, not ${height}`);
	const out = new Uint8Array(SIDE * SIDE * 4);
	out.set(rgba);
	const copy = (sx: number, sy: number, dx: number, dy: number, w: number, h: number) => {
		for (let row = 0; row < h; row++) {
			out.copyWithin(((dy + row) * SIDE + dx) * 4, ((sy + row) * SIDE + sx) * 4, ((sy + row) * SIDE + sx + w) * 4);
		}
	};
	copy(0, 16, 16, 48, 16, 16); // right leg → left leg
	copy(40, 16, 32, 48, 16, 16); // right arm → left arm
	return out;
}
