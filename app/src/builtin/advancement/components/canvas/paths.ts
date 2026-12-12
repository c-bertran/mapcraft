// Jar paths of the game's advancement sprites (verified in the 26.4 client jar listing), relative to assets/minecraft/textures/gui/.
export const FRAME_SPRITE = (frame: 'task' | 'goal' | 'challenge'): string => `sprites/advancements/${frame}_frame_unobtained.png`;
export const TOAST_SPRITE = 'sprites/toast/advancement.png';

/** Background id as stored (`minecraft:gui/advancements/backgrounds/stone` or the full `minecraft:textures/...png`) -> path under gui/; undefined for another namespace. */
export function backgroundPath(id: string | undefined): string | undefined {
	const m = /^(?:minecraft:)?(?:textures\/)?gui\/(.+?)(?:\.png)?$/.exec(id ?? '');
	return m ? `${m[1]}.png` : undefined;
}
