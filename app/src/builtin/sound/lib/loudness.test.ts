import { describe, expect, it } from 'vitest';
import { gainToTarget, integratedLoudness, samplePeak } from './loudness';

const sine = (amp: number, rate: number, seconds = 5, freq = 997) => Float32Array.from({ length: rate * seconds }, (_, i) => amp * Math.sin(2 * Math.PI * freq * i / rate));

describe('loudness', () => {
	it('reads a 0 dBFS 997 Hz sine in one channel at -3.01 LUFS (BS.1770)', () => {
		expect(integratedLoudness([sine(1, 48000)], 48000)).toBeCloseTo(-3.01, 1);
	});

	it('follows the level and the channel count', () => {
		expect(integratedLoudness([sine(0.1, 48000)], 48000)).toBeCloseTo(-23.01, 1);
		expect(integratedLoudness([sine(0.1, 48000), sine(0.1, 48000)], 48000)).toBeCloseTo(-20, 1);
	});

	it('is sample rate independent', () => {
		for (const rate of [22050, 44100, 96000]) expect(integratedLoudness([sine(0.1, rate)], rate)).toBeCloseTo(-23.01, 1);
	});

	it('gates out silence around the signal', () => {
		const s = sine(0.1, 48000);
		const padded = new Float32Array(s.length * 3);
		padded.set(s, s.length);
		// Only the edge blocks (partly silent) pull the mean down; the ungated mean would be near -27.8.
		const l = integratedLoudness([padded], 48000);
		expect(l).toBeGreaterThan(-23.7);
		expect(l).toBeLessThan(-23);
	});

	it('returns -Infinity for silence and for clips shorter than a block', () => {
		expect(integratedLoudness([new Float32Array(48000 * 2)], 48000)).toBe(-Infinity);
		expect(integratedLoudness([sine(0.5, 48000, 0.2)], 48000)).toBe(-Infinity);
		expect(samplePeak([new Float32Array(10)])).toBe(-Infinity);
	});

	it('measures the sample peak in dBFS', () => {
		expect(samplePeak([sine(0.5, 48000, 1, 1000)])).toBeCloseTo(-6.02, 1);
	});
});

describe('gainToTarget', () => {
	it('reaches -14 LUFS when the peak allows it', () => {
		expect(gainToTarget(-20, -12)).toBeCloseTo(6);
		expect(gainToTarget(-10, -3)).toBeCloseTo(-4);
	});

	it('caps the gain so the peak stays at -1 dBFS', () => {
		expect(gainToTarget(-24, -6)).toBeCloseTo(5);
		expect(gainToTarget(-24, -6) + -6).toBeLessThanOrEqual(-1 + 1e-9);
	});

	it('does nothing for silence', () => {
		expect(gainToTarget(-Infinity, -Infinity)).toBe(0);
	});
});
