import { readFile } from '@tauri-apps/plugin-fs';
import { fetch } from '@tauri-apps/plugin-http';
import type { MapData } from '@/app/core/mapFile';
import { mapPackDir } from '@/app/core/packs';
import { decodePng } from '@/app/core/world/png';
import { squareSkin } from '@/app/core/world/skin';
import { env } from '@/app/env';
import { gameJar } from '@/app/gameData';

export type Skin = { rgba: Uint8Array; slim: boolean };
type NpcSkin = NonNullable<MapData['npcs']>[number]['skin'];

const STEVE = 'assets/minecraft/textures/entity/player/wide/steve.png';
const WEEK = 7 * 24 * 3600 * 1000;
const loaded = new Map<string, Promise<Skin>>();

const decode = (png: Uint8Array, slim: boolean): Skin => {
	const { width, height, rgba } = decodePng(png);
	return { rgba: squareSkin(width, height, rgba), slim };
};

async function steve(): Promise<Skin> {
	const png = (await gameJar())?.read(STEVE);
	// no jar: a flat grey player, still placed and turned
	return png ? decode(png, false) : { rgba: new Uint8Array(64 * 64 * 4).fill(160), slim: false };
}

const base64 = (bytes: Uint8Array) => {
	let s = '';
	for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return btoa(s);
};
const bytesOf = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function json<T>(url: string): Promise<T> {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`${r.status} ${url}`);
	return r.json() as Promise<T>;
}

// The skin of a Minecraft account, from Mojang; kept a week in localStorage so a map opens offline.
async function account(name: string): Promise<Skin> {
	const key = `mapcraft.skin.${name.toLowerCase()}`;
	const stored = JSON.parse(localStorage.getItem(key) ?? 'null') as { png: string; slim: boolean; at: number } | null;
	if (stored && Date.now() - stored.at < WEEK) return decode(bytesOf(stored.png), stored.slim);
	try {
		const { id } = await json<{ id: string }>(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`);
		const profile = await json<{ properties: { name: string; value: string }[] }>(`https://sessionserver.mojang.com/session/minecraft/profile/${id}`);
		const value = profile.properties.find((p) => p.name === 'textures')?.value;
		const skin = value && (JSON.parse(atob(value)) as { textures: { SKIN?: { url: string; metadata?: { model?: string } } } }).textures.SKIN;
		if (!skin) return await steve();
		const r = await fetch(skin.url.replace(/^http:/, 'https:'));
		if (!r.ok) throw new Error(`${r.status} ${skin.url}`);
		const png = new Uint8Array(await r.arrayBuffer());
		const slim = skin.metadata?.model === 'slim';
		const out = decode(png, slim);
		localStorage.setItem(key, JSON.stringify({ png: base64(png), slim, at: Date.now() }));
		return out;
	} catch (e) {
		console.warn('[skin]', name, e);
		// offline or unknown: the last known skin, however old, then Steve
		return stored ? decode(bytesOf(stored.png), stored.slim) : steve();
	}
}

// A texture id like minecraft:entity/player/slim/alex: the client jar, or the map's resource pack.
async function texture(id: string, worldDir: string): Promise<Skin> {
	const [ns, path] = id.includes(':') ? id.split(':') : ['minecraft', id];
	const file = `assets/${ns}/textures/${path}.png`;
	const slim = /(^|\/)slim\//.test(path);
	try {
		const map = worldDir.replace(/[\\/]+$/, '').split(/[\\/]/).pop()!;
		return decode(await readFile(`${env.resource}/${mapPackDir(map)}/${file}`), slim);
	} catch {
		const png = (await gameJar())?.read(file);
		return png ? decode(png, slim) : steve();
	}
}

/** The skin of an NPC: never fails, Steve stands in for what cannot be read. */
export function skinOf(skin: NpcSkin, worldDir: string): Promise<Skin> {
	const key = skin.type === 'player' ? `p:${skin.name.toLowerCase()}` : `t:${worldDir}:${skin.texture}`;
	let p = loaded.get(key);
	if (!p) {
		p = (skin.type === 'player' ? account(skin.name) : texture(skin.texture, worldDir)).catch(() => steve());
		loaded.set(key, p);
	}
	return p;
}
