import { describe, expect, it } from 'vitest';
import { blinkTicks, faceChanges, lipShapes } from './face';
import type { MapData } from '../mapFile';

type Actor = MapData['cutscenes'][number]['actors'][number];
const lips = { closed: 'm:closed', open: 'm:open', wide: 'm:wide' };
const eyes = { open: 'm:eyes', closed: 'm:eyes_closed' };
const actor = (face: NonNullable<Actor['face']>): Actor => ({ id: 1, name: 'head', entity: 'minecraft:item_display', data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [], face });
const line = (t: number, text: string, duration: number) => ({ id: 1, t, actor: 1, text, duration, display: 'subtitle' as const });

describe('lipShapes', () => {
	it('walks the letters of a short word and closes at the end', () => {
		expect(lipShapes('oui', 10, 12)).toEqual([{ t: 10, shape: 'wide' }, { t: 14, shape: 'open' }, { t: 22, shape: 'closed' }]);
	});
	it('reads accents as their base letter', () => {
		expect(lipShapes('été à côté', 0, 30)).toHaveLength(lipShapes('ete a cote', 0, 30).length);
		expect(lipShapes('Bonjour, ça va ?', 0, 40)).toEqual(lipShapes('Bonjour, ca va ?', 0, 40));
	});
	it('keeps 2 ticks between changes, stays inside the span and ends closed', () => {
		const out = lipShapes('Bonjour, ça va ? Je suis très content', 5, 20);
		expect(out.length).toBeGreaterThan(1);
		out.slice(1).forEach((c, i) => expect(c.t - out[i].t).toBeGreaterThanOrEqual(2));
		expect(out.at(-1)).toEqual({ t: 25, shape: 'closed' });
		expect(out.every((c) => c.t <= 25)).toBe(true);
	});
	it('returns nothing for no text or under 2 ticks', () => {
		expect(lipShapes('', 0, 20)).toEqual([]);
		expect(lipShapes('oui', 0, 1)).toEqual([]);
	});
});

describe('blinkTicks', () => {
	it('is deterministic per seed, with exact jittered positions', () => {
		expect(blinkTicks(2, 0, 200, 1)).toEqual([37, 87, 114, 162, 196]);
		expect(blinkTicks(2, 0, 200, 1)).toEqual(blinkTicks(2, 0, 200, 1));
		expect(blinkTicks(2, 0, 200, 2)).not.toEqual(blinkTicks(2, 0, 200, 1));
	});
	it('is off for 0 or a period under 8 ticks', () => {
		expect(blinkTicks(0, 0, 200, 1)).toEqual([]);
		expect(blinkTicks(0.3, 0, 200, 1)).toEqual([]);
	});
});

describe('faceChanges', () => {
	it('blinks closed then open, and skips a blink that overlaps a line', () => {
		const a = actor({ keys: [], blink: 2, eyes });
		expect([...faceChanges(a, [], 0, 100)]).toEqual([[37, 'm:eyes_closed'], [40, 'm:eyes'], [87, 'm:eyes_closed'], [90, 'm:eyes']]);
		const talking = faceChanges(actor({ keys: [], blink: 2, eyes, lips }), [line(1.8, 'a', 0.5)], 0, 100);
		expect(talking.get(37)).toBeUndefined();
		expect(talking.get(87)).toBe('m:eyes_closed');
	});
	it('moves the lips for the lines of this actor only', () => {
		const a = actor({ keys: [], blink: 0, lips });
		expect([...faceChanges(a, [line(0, 'oui', 0.6)], 0, 100)]).toEqual([[0, 'm:wide'], [4, 'm:open'], [12, 'm:closed']]);
		expect(faceChanges(a, [{ ...line(0, 'oui', 0.6), actor: 2 }], 0, 100).size).toBe(0);
	});
	it('lets a key win over a derived shape on the same tick', () => {
		const a = actor({ keys: [{ t: 0.2, model: 'm:key' }], blink: 0, lips });
		expect(faceChanges(a, [line(0, 'oui', 0.6)], 0, 100).get(4)).toBe('m:key');
	});
	it('drops ticks outside the window and repeated models', () => {
		const a = actor({ keys: [{ t: 0, model: 'm:a' }, { t: 0.1, model: 'm:a' }, { t: 9, model: 'm:b' }], blink: 0 });
		expect([...faceChanges(a, [], 0, 100)]).toEqual([[0, 'm:a']]);
	});
});
