const grass = new Set(['grass_block', 'short_grass', 'tall_grass', 'fern', 'large_fern', 'sugar_cane', 'vine', 'lily_pad']);

/** Minecraft's fixed map tints, or white when the texture needs no tint. */
export function blockTint(id: string): number {
	const name = id.replace(/^minecraft:/, '');
	if (grass.has(name)) return 0x91bd59;
	if (name === 'birch_leaves') return 0x80a755;
	if (name === 'spruce_leaves') return 0x619961;
	if (name.endsWith('_leaves')) return 0x77ab2f;
	if (name === 'water') return 0x3f76e4;
	return 0xffffff;
}
