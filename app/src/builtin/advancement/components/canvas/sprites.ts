import { ref, watchEffect, type Ref } from 'vue';
import { gameJar, textureUrl } from '@/app/gameData';

// data: URLs of jar textures; undefined while loading or when the client jar is missing (the components then draw a CSS fallback).
const urls = new Map<string, Promise<string | undefined>>();
const spriteUrl = (path: string): Promise<string | undefined> => {
	let u = urls.get(path);
	if (!u) {
		u = gameJar().then((j) => {
			const png = j?.read(`assets/minecraft/textures/gui/${path}`);
			return png ? `data:image/png;base64,${btoa(String.fromCharCode(...png))}` : undefined; // sprites are tiny, no chunking needed
		});
		urls.set(path, u);
	}
	return u;
};

function useUrl(key: () => string | undefined, load: (k: string) => Promise<string | undefined>): Ref<string | undefined> {
	const url = ref<string>();
	watchEffect((onCleanup) => {
		let live = true;
		onCleanup(() => { live = false; });
		const k = key();
		url.value = undefined;
		if (k) void load(k).then((u) => { if (live) url.value = u; });
	});
	return url;
}

/** A GUI sprite or texture, path relative to textures/gui/. */
export const useSprite = (path: () => string | undefined) => useUrl(path, spriteUrl);
/** An item icon (same resolver as the item picker). */
export const useItem = (id: () => string | undefined) => useUrl(id, textureUrl);
