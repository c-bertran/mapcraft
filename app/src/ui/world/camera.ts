import type { Pose } from '@/app/core/gen/cutscene';

/** Minecraft eye pose to the column-major view matrix used by the world renderer. */
export function cameraViewMatrix([x, y, z, yaw, pitch]: Pose): Float32Array {
	const yawRad = yaw * Math.PI / 180, pitchRad = pitch * Math.PI / 180;
	const sy = Math.sin(yawRad), cy = Math.cos(yawRad), sp = Math.sin(pitchRad), cp = Math.cos(pitchRad);
	const right = [-cy, 0, -sy], up = [-sy * sp, cp, cy * sp], back = [sy * cp, sp, -cy * cp];
	return new Float32Array([
		right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
		-(right[0] * x + right[2] * z), -(up[0] * x + up[1] * y + up[2] * z), -(back[0] * x + back[1] * y + back[2] * z), 1,
	]);
}

// Same projection as the renderer: vertical field of view 70°, near 0.1, far 500.
const focal = (height: number) => height / (2 * Math.tan(35 * Math.PI / 180));

/** World point to CSS pixels of a width × height view, or undefined behind the eye or past the far plane. */
export function projector(m: Float32Array, width: number, height: number) {
	const f = focal(height);
	return (x: number, y: number, z: number): [number, number] | undefined => {
		const vz = m[2] * x + m[6] * y + m[10] * z + m[14];
		if (vz >= -0.1 || vz < -500) return;
		const s = f / -vz;
		return [width / 2 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * s, height / 2 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * s];
	};
}

/** Ray from the eye of `pose` through a pixel, the inverse of `projector`; `dir` has unit length. */
export function screenRay(pose: Pose, x: number, y: number, width: number, height: number) {
	const m = cameraViewMatrix(pose), f = focal(height), cx = (x - width / 2) / f, cy = (height / 2 - y) / f;
	// Rows of m are the camera axes (right, up, back): forward is -back.
	const dir = [0, 1, 2].map((i) => m[i * 4] * cx + m[i * 4 + 1] * cy - m[i * 4 + 2]), length = Math.hypot(...dir);
	return { origin: pose.slice(0, 3), dir: dir.map((v) => v / length) };
}

/** Where the ray meets the plane through `point` with `normal`, or undefined when parallel or behind. */
export function rayPlane(origin: number[], dir: number[], point: number[], normal: number[]): number[] | undefined {
	const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d = dot(dir, normal);
	if (Math.abs(d) < 1e-6) return;
	const t = dot(point.map((v, i) => v - origin[i]), normal) / d;
	return t > 0 ? origin.map((v, i) => v + dir[i] * t) : undefined;
}

/** World point to CSS pixels, or undefined when not visible. */
export type Projector = ReturnType<typeof projector>;
