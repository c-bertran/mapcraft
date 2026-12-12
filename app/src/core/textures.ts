export interface Reader {
	readJson<T>(path: string): T | undefined;
	read(path: string): Uint8Array | undefined;
}

type Json = { [key: string]: unknown };
type ModelFile = { parent?: string; textures?: Record<string, unknown> };

const SLOTS = ['layer0', 'all', 'side', 'top', 'front', 'end', 'north', 'up', 'particle'];
const bare = (id: string): string => id.replace(/^minecraft:/, '');

function firstModel(node: unknown): string | undefined {
	if (!node || typeof node !== 'object') {
		return undefined;
	}
	const object = node as Json;
	if (typeof object.model === 'string') {
		return object.model;
	}
	if (typeof object.base === 'string') {
		return object.base;
	}
	for (const value of Object.values(object)) {
		const found = firstModel(value);
		if (found) {
			return found;
		}
	}
	return undefined;
}

function sprite(value: unknown): string | undefined {
	if (typeof value === 'string') {
		return value;
	}
	const inner = (value as Json | undefined)?.sprite;
	return typeof inner === 'string' ? inner : undefined;
}

function modelTexture(jar: Reader, model: string): string | undefined {
	let textures: Record<string, string> = {};
	let current: string | undefined = bare(model);
	for (let depth = 0; current && depth < 6; depth++) {
		const file: ModelFile | undefined = jar.readJson(`assets/minecraft/models/${current}.json`);
		if (!file) {
			break;
		}
		const own: Record<string, string> = {};
		for (const [key, value] of Object.entries(file.textures ?? {})) {
			const path = sprite(value);
			if (path) {
				own[key] = path;
			}
		}
		textures = { ...own, ...textures };
		current = file.parent ? bare(file.parent) : undefined;
	}
	let texture = SLOTS.map((slot) => textures[slot]).find((value) => typeof value === 'string') ?? Object.values(textures)[0];
	for (let i = 0; texture?.startsWith('#') && i < 5; i++) {
		texture = textures[texture.slice(1)];
	}
	return texture && !texture.startsWith('#') ? bare(texture) : undefined;
}

export function textureOf(jar: Reader, id: string): Uint8Array | undefined {
	const name = bare(id);
	const definition = jar.readJson<{ model?: unknown }>(`assets/minecraft/items/${name}.json`);
	for (const model of [firstModel(definition?.model), `item/${name}`, `block/${name}`]) {
		const texture = model && modelTexture(jar, model);
		const png = texture && jar.read(`assets/minecraft/textures/${texture}.png`);
		if (png) {
			return png;
		}
	}
	return undefined;
}
