import { exists, readFile } from '@tauri-apps/plugin-fs';
import { surface } from '@/app/core/world/region';
import { blockTint } from '@/app/core/world/tints';
import { gameJar, textureUrl } from '@/app/gameData';
import type { Cutscene } from './interface';

type Area = { x0: number; z0: number; x1: number; z1: number; capped: boolean };
const regions = new Map<string, Promise<Uint8Array | undefined>>();
const colors = new Map<string, Promise<[number, number, number]>>();

export function reliefArea(cutscene: Cutscene): Area | undefined {
	const keys = [...cutscene.camera.keys, ...cutscene.actors.flatMap((actor) => actor.keys)];
	if (!keys.length) return;
	const xs = keys.map((key) => key.x), zs = keys.map((key) => key.z);
	let x0 = Math.floor(Math.min(...xs)) - 32, x1 = Math.ceil(Math.max(...xs)) + 32;
	let z0 = Math.floor(Math.min(...zs)) - 32, z1 = Math.ceil(Math.max(...zs)) + 32;
	const capped = x1 - x0 + 1 > 512 || z1 - z0 + 1 > 512;
	if (x1 - x0 + 1 > 512) { x0 = Math.floor((x0 + x1 - 511) / 2); x1 = x0 + 511; }
	if (z1 - z0 + 1 > 512) { z0 = Math.floor((z0 + z1 - 511) / 2); z1 = z0 + 511; }
	return { x0, z0, x1, z1, capped };
}

async function region(path: string): Promise<Uint8Array | undefined> {
	let result = regions.get(path);
	if (!result) {
		result = (async () => await exists(path) ? await readFile(path) : undefined)();
		regions.set(path, result);
	}
	return result;
}

async function blockColor(id: string): Promise<[number, number, number]> {
	let result = colors.get(id);
	if (!result) {
		result = (async () => {
			for (const candidate of [`${id}_top`, id, `${id}_side`, `${id}_still`]) { // _still: water, lava
				let url = await textureUrl(candidate);
				let temporary = false;
				// Texture variants often have no corresponding block model.
				if (!url && candidate.startsWith('minecraft:')) {
					const png = (await gameJar())?.read(`assets/minecraft/textures/block/${candidate.slice(10)}.png`);
					if (png) { url = URL.createObjectURL(new Blob([png as BlobPart], { type: 'image/png' })); temporary = true; }
				}
				if (!url) continue;
				try {
					const image = new Image();
					image.src = url;
					await image.decode();
					const canvas = document.createElement('canvas');
					canvas.width = image.width; canvas.height = image.height;
					const ctx = canvas.getContext('2d');
					if (!ctx) break;
					ctx.drawImage(image, 0, 0);
					const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
					let red = 0, green = 0, blue = 0, weight = 0;
					for (let i = 0; i < data.length; i += 4) { const a = data[i + 3]; red += data[i] * a; green += data[i + 1] * a; blue += data[i + 2] * a; weight += a; }
					if (weight) {
						const tint = blockTint(id);
						return [red / weight * ((tint >> 16) & 255) / 255, green / weight * ((tint >> 8) & 255) / 255, blue / weight * (tint & 255) / 255];
					}
				} catch { /* Try the next texture. */ }
				finally { if (temporary) URL.revokeObjectURL(url); }
			}
			return [128, 128, 128];
		})();
		colors.set(id, result);
	}
	return result;
}

/** Read overworld regions and render one pixel per column. */
export async function renderRelief(mapDir: string, area: Area, refresh = false): Promise<string> {
	if (refresh) regions.clear();
	const { x0, z0, x1, z1 } = area;
	const width = x1 - x0 + 1, height = z1 - z0 + 1;
	const top = new Int16Array(width * height).fill(-32768);
	const blocks = Array<string>(width * height).fill('');
	// shortcut: overworld only, add a cutscene dimension when someone needs it
	for (let rz = Math.floor(z0 / 512); rz <= Math.floor(z1 / 512); rz++) {
		for (let rx = Math.floor(x0 / 512); rx <= Math.floor(x1 / 512); rx++) {
			// 26.x keeps the overworld under dimensions/; worlds saved by older versions have region/ at the root
			const name = `r.${rx}.${rz}.mca`;
			const bytes = await region(`${mapDir}/dimensions/minecraft/overworld/region/${name}`) ?? await region(`${mapDir}/region/${name}`);
			if (!bytes) continue;
			const part = surface(bytes, { x0: Math.max(x0, rx * 512), z0: Math.max(z0, rz * 512), x1: Math.min(x1, rx * 512 + 511), z1: Math.min(z1, rz * 512 + 511) });
			for (let z = 0; z < part.h; z++) for (let x = 0; x < part.w; x++) {
				const from = z * part.w + x, to = (part.z0 + z - z0) * width + part.x0 + x - x0;
				top[to] = part.top[from]; blocks[to] = part.block[from];
			}
		}
	}
	const ids = [...new Set(blocks.filter(Boolean))];
	const palette = new Map(await Promise.all(ids.map(async (id) => [id, await blockColor(id)] as const)));
	const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Canvas unavailable');
	const image = ctx.createImageData(width, height);
	for (let i = 0; i < blocks.length; i++) {
		if (!blocks[i]) continue;
		const north = i >= width ? top[i - width] : -32768;
		const shade = north === -32768 ? 1 : top[i] > north ? 1.12 : top[i] < north ? 0.82 : 1;
		const color = palette.get(blocks[i])!;
		for (let channel = 0; channel < 3; channel++) image.data[i * 4 + channel] = Math.min(255, color[channel] * shade);
		image.data[i * 4 + 3] = 255;
	}
	ctx.putImageData(image, 0, 0);
	return canvas.toDataURL();
}
