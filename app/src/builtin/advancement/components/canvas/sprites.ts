import { ref, watchEffect, type Ref } from 'vue';
import { gameJar, textureUrl } from '@/app/gameData';

export const FRAME_SPRITE = (frame: string): string => `sprites/advancements/${frame}_frame_unobtained.png`;
export const TOAST_SPRITE = 'sprites/toast/advancement.png';

// Stored as `minecraft:gui/advancements/backgrounds/stone` or the full `minecraft:textures/...png`; the path under textures/gui/.
export function backgroundPath(id: string | undefined): string | undefined {
	const m = /^(?:minecraft:)?(?:textures\/)?gui\/(.+?)(?:\.png)?$/.exec(id ?? '');
	return m ? `${m[1]}.png` : undefined;
}

const urls = new Map<string, Promise<string | undefined>>();

function spriteUrl(path: string): Promise<string | undefined> {
	let url = urls.get(path);
	if (!url) {
		url = gameJar().then((jar) => {
			const png = jar?.read(`assets/minecraft/textures/gui/${path}`);
			return png ? `data:image/png;base64,${btoa(String.fromCharCode(...png))}` : undefined;
		});
		urls.set(path, url);
	}
	return url;
}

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

export const useSprite = (path: () => string | undefined) => useUrl(path, spriteUrl);
export const useItem = (id: () => string | undefined) => useUrl(id, textureUrl);
