import { describe, expect, it } from 'vitest';
import { faceChanges } from './face';
import type { MapData } from '../mapFile';

type Actor = MapData['cutscenes'][number]['actors'][number];
const lips = { closed: 'm:closed', open: 'm:open', wide: 'm:wide' };
const eyes = { open: 'm:eyes', closed: 'm:eyes_closed' };
const actor = (face: NonNullable<Actor['face']>): Actor => ({ id: 1, name: 'head', entity: 'minecraft:item_display', data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [], face });
const line = (t: number, text: string, duration: number) => ({ id: 1, t, actor: 1, text, duration, display: 'subtitle' as const });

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
