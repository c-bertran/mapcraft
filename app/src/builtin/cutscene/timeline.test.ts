import { describe, expect, it } from 'vitest';
import { clamp, freeTime, rulerStep, snapToTick, stackLabels } from './timeline';

describe('cutscene timeline', () => {
	it('snaps to ticks and clamps to the timeline', () => {
		expect(snapToTick(1.077)).toBe(1.1);
		expect(clamp(-1, 0, 5)).toBe(0);
		expect(clamp(7, 0, 5)).toBe(5);
		expect(clamp(3, 0, 5)).toBe(3);
	});

	it('pushes a new key past the ones already there', () => {
		expect(freeTime([{ t: 2 }, { t: 3 }], 2.01)).toBe(4);
		expect(freeTime([{ t: 2 }], 1)).toBe(1);
	});

	it('chooses the ruler step for the zoom', () => {
		expect([rulerStep(20), rulerStep(60), rulerStep(140)]).toEqual([1, 0.5, 0.25]);
	});

	it('stacks overlapping labels and accounts for a flipped end label', () => {
		const labels = [{ t: 2, name: 'end', flip: true }, { t: 0, name: 'start' }, { t: 0.2, name: 'bell' }];
		const stacked = stackLabels(labels, 50);
		expect(stacked.map(({ label, line }) => [label.name, line])).toEqual([['start', 0], ['bell', 1], ['end', 0]]);
		expect(labels[0].name).toBe('end');
	});
});
