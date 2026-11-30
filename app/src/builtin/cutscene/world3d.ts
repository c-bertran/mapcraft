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
