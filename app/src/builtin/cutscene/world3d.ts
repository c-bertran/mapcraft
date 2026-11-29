import { BlockDefinition, BlockModel, Identifier, TextureAtlas } from 'deepslate';
import type { Resources } from 'deepslate';
import type { Block } from '@/app/core/world/region';
import type { Pose } from '@/app/core/gen/cutscene';
import { gameJar } from '@/app/gameData';

type Element = { from: number[]; to: number[]; rotation?: unknown; faces?: Record<string, { texture: string }> };
type Model = { parent?: string; textures?: Record<string, string | { sprite: string }>; elements?: Element[] };
type Definition = { variants?: Record<string, unknown>; multipart?: unknown };
type Jar = NonNullable<Awaited<ReturnType<typeof gameJar>>>;

/** Minecraft eye pose to the column-major view matrix used by deepslate. */
export function cameraViewMatrix([x, y, z, yaw, pitch]: Pose): Float32Array {
	const yawRad = yaw * Math.PI / 180, pitchRad = pitch * Math.PI / 180;
	const sy = Math.sin(yawRad), cy = Math.cos(yawRad), sp = Math.sin(pitchRad), cp = Math.cos(pitchRad);
	const right = [-cy, 0, -sy], up = [-sy * sp, cp, cy * sp], back = [sy * cp, sp, -cy * cp];
	return new Float32Array([
		right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
		-(right[0] * x + right[2] * z), -(up[0] * x + up[1] * y + up[2] * z), -(back[0] * x + back[1] * y + back[2] * z), 1,
	]);
}

export function textureId(id: string): string { return id.includes(':') ? id : `minecraft:${id}`; }

/** Textures used by deepslate's built-in fluid renderer. */
export function fluidTextureIds(blocks: readonly Block[]): string[] {
	const water = blocks.some((b) => textureId(b.id) === 'minecraft:water' || b.properties.waterlogged === 'true');
	const lava = blocks.some((b) => textureId(b.id) === 'minecraft:lava');
	return [ ...(water ? ['minecraft:block/water_still', 'minecraft:block/water_flow'] : []),
		...(lava ? ['minecraft:block/lava_still', 'minecraft:block/lava_flow'] : []) ];
}
/** Conservative: all six cube faces must resolve to textures without any alpha. */
export function opaqueModel(model: Model, opaqueTextures: Set<string>): boolean {
	if (model.elements?.length !== 1) return false;
	const e = model.elements[0];
	if (e.rotation || e.from.join(',') !== '0,0,0' || e.to.join(',') !== '16,16,16') return false;
	return ['up', 'down', 'north', 'south', 'east', 'west'].every((face) => {
		let texture = e.faces?.[face]?.texture;
		const seen = new Set<string>();
		while (texture?.startsWith('#') && !seen.has(texture)) {
			seen.add(texture);
			const value: string | { sprite: string } | undefined = model.textures?.[texture.slice(1)];
			texture = typeof value === 'string' ? value : value?.sprite;
		}
		return !!texture && !texture.startsWith('#') && opaqueTextures.has(textureId(texture));
	});
}

let cachedJar: Jar | undefined;
let definitions = new Map<string, Definition | undefined>();
let rawModels = new Map<string, Model | undefined>();
let images = new Map<string, Promise<{ blob: Blob; opaque: boolean } | undefined>>();
let parsedDefinitions = new Map<string, BlockDefinition>();
let parsedModels = new Map<string, BlockModel>();
function json<T>(jar: Jar, path: string): T | undefined {
	const bytes = jar.files[path] ?? jar.read(path);
	return bytes ? JSON.parse(new TextDecoder().decode(bytes)) as T : undefined;
}
function path(id: string, folder: string, ext: string): string {
	const [namespace, name] = textureId(id).split(':');
	return `assets/${namespace}/${folder}/${name}.${ext}`;
}
function image(jar: Jar, id: string): Promise<{ blob: Blob; opaque: boolean } | undefined> {
	let result = images.get(id);
	if (!result) {
		result = (async () => {
			const bytes = jar.read(path(id, 'textures', 'png'));
			if (!bytes) return undefined;
			const blob = new Blob([bytes as BlobPart], { type: 'image/png' });
			const bitmap = await createImageBitmap(blob);
			try {
				const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
				const ctx = canvas.getContext('2d');
				if (!ctx) throw new Error('Canvas unavailable');
				ctx.drawImage(bitmap, 0, 0);
				const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
				let opaque = true;
				for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== 255) { opaque = false; break; }
				return { blob, opaque };
			} finally { bitmap.close(); }
		})();
		images.set(id, result);
	}
	return result;
}

/** Build an atlas containing only textures referenced by blocks in this area. */
export async function worldResources(blocks: readonly Block[]): Promise<Resources> {
	const jar = await gameJar();
	if (!jar) throw new Error('Minecraft client jar unavailable');
	if (cachedJar !== jar) { cachedJar = jar; definitions = new Map(); rawModels = new Map(); images = new Map(); parsedDefinitions = new Map(); parsedModels = new Map(); }
	const defs = new Map<string, BlockDefinition>(), defaults = new Map<string, Record<string, string>>();
	const models = new Map<string, BlockModel>(), merged = new Map<string, Model>(), perBlock = new Map<string, string[]>();
	const needed = new Set(fluidTextureIds(blocks));
	function loadModel(name: string, stack = new Set<string>()): Model | undefined {
		const id = textureId(name);
		if (merged.has(id)) return merged.get(id);
		if (stack.has(id)) return undefined;
		stack.add(id);
		if (!rawModels.has(id)) rawModels.set(id, json<Model>(jar!, path(id, 'models', 'json')));
		const raw = rawModels.get(id);
		if (!raw) { if (!parsedModels.has(id)) parsedModels.set(id, BlockModel.fromJson({})); models.set(id, parsedModels.get(id)!); return undefined; }
		const parent = raw.parent ? loadModel(raw.parent, stack) : undefined;
		const combined: Model = { elements: raw.elements ?? parent?.elements, textures: { ...parent?.textures, ...raw.textures } };
		merged.set(id, combined);
		if (!parsedModels.has(id)) parsedModels.set(id, BlockModel.fromJson(raw));
		models.set(id, parsedModels.get(id)!);
		for (const value of Object.values(combined.textures ?? {})) {
			const tex = typeof value === 'string' ? value : value.sprite;
			if (tex && !tex.startsWith('#')) needed.add(textureId(tex));
		}
		return combined;
	}
	function collect(value: unknown, ids: string[]): void {
		if (Array.isArray(value)) { value.forEach((v) => collect(v, ids)); return; }
		if (!value || typeof value !== 'object') return;
		for (const [key, v] of Object.entries(value)) {
			if (key === 'model' && typeof v === 'string') { const id = textureId(v); ids.push(id); loadModel(id); }
			else collect(v, ids);
		}
	}
	for (const id of new Set(blocks.map((b) => textureId(b.id)))) {
		if (!definitions.has(id)) definitions.set(id, json<Definition>(jar, path(id, 'blockstates', 'json')));
		const def = definitions.get(id);
		if (!def) continue;
		if (!parsedDefinitions.has(id)) parsedDefinitions.set(id, BlockDefinition.fromJson(def));
		defs.set(id, parsedDefinitions.get(id)!);
		const first = Object.keys(def.variants ?? {})[0] ?? '';
		defaults.set(id, Object.fromEntries(first.split(',').filter((v) => v.includes('=')).map((v) => v.split('='))));
		const ids: string[] = []; collect(def, ids); perBlock.set(id, ids);
	}
	for (const model of models.values()) model.flatten({ getBlockModel: (id) => models.get(id.toString()) ?? null });
	const textures: Record<string, Blob> = {}, opaqueTextures = new Set<string>();
	await Promise.all([...needed].map(async (id) => { const img = await image(jar, id); if (img) { textures[id] = img.blob; if (img.opaque) opaqueTextures.add(id); } }));
	const atlas = await TextureAtlas.fromBlobs(textures);
	return {
		getBlockDefinition: (id: Identifier) => defs.get(id.toString()) ?? null,
		getBlockModel: (id: Identifier) => models.get(id.toString()) ?? null,
		getBlockFlags: (id: Identifier) => {
			const name = id.toString(), ids = perBlock.get(name) ?? [];
			return { opaque: name !== 'minecraft:water' && name !== 'minecraft:lava' && !definitions.get(name)?.multipart && ids.length > 0 && ids.every((key) => { const model = merged.get(key); return !!model && opaqueModel(model, opaqueTextures); }), semi_transparent: name === 'minecraft:water', self_culling: name === 'minecraft:water' || name === 'minecraft:lava' };
		},
		getBlockProperties: () => null,
		getDefaultBlockProperties: (id: Identifier) => defaults.get(id.toString()) ?? null,
		getTextureAtlas: () => atlas.getTextureAtlas(), getTextureUV: (id: Identifier) => atlas.getTextureUV(id), getPixelSize: () => atlas.getPixelSize(),
	};
}


