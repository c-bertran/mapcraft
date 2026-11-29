import { describe, expect, it } from 'vitest';
import { blockTint } from './tints.ts';

describe('block tints', () => {
	it('uses grass, leaf, water and neutral map colours', () => {
		expect(blockTint('minecraft:grass_block')).toBe(0x91bd59);
		expect(blockTint('minecraft:oak_leaves')).toBe(0x77ab2f);
		expect(blockTint('minecraft:birch_leaves')).toBe(0x80a755);
		expect(blockTint('minecraft:spruce_leaves')).toBe(0x619961);
		expect(blockTint('minecraft:water')).toBe(0x3f76e4);
		expect(blockTint('minecraft:stone')).toBe(0xffffff);
	});
});
