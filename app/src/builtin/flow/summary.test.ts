import { expect, it } from 'vitest';
import type { MapData } from '@/app/core/mapFile';
import { summary } from './summary';

const map: MapData = {
	version: 2,
	cutscenes: [],
	sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] },
	recipes: [],
	advancements: [],
	zones: [{ id: 3, name: 'gate', boxes: [], detect: 'body', enabled: true }],
};
const t = (k: string) => k.split('.').slice(3).join('.');
const node = (type: string, w: object) => ({ id: 1, type, x: 0, y: 0, with: w as never });

it('names what the map has and reads the limit', () => {
	expect(summary(node('zone.enter', { zone: 3, limit: 'cooldown', cooldown: 30 }), map, t)).toBe('gate · opt.limit.cooldown 30 s');
	expect(summary(node('zone.enter', { zone: 8, limit: 'each', cooldown: 0 }), map, t)).toBe('field.zone 8?');
});
it('leaves the triggering player out and names the other targets', () => {
	expect(summary(node('player.give', { item: 'minecraft:stone', count: 2, who: { kind: 'activator' } }), map, t)).toBe('minecraft:stone · 2');
	expect(summary(node('player.give', { item: 'minecraft:stone', count: 2, who: { kind: 'zone', zone: 3 } }), map, t)).toBe('minecraft:stone · 2 · gate');
});
