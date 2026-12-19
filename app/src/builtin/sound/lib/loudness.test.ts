import { describe, expect, it } from 'vitest';
import { gainToTarget, measure } from './loudness';

const sine = (amp: number, rate: number, seconds = 5, freq = 997) => Float32Array.from({ length: rate * seconds }, (_, i) => amp * Math.sin(2 * Math.PI * freq * i / rate));
const lufs = (c: Float32Array[], rate: number) => measure(c, rate).lufs;

describe('measure', () => {
	// BS.1770: a 0 dBFS 997 Hz sine in one channel reads -3.01 LUFS; -20 dB lower, -23.01; two channels add 3 dB.
	it.each([
		['0 dBFS, 48 kHz', 1, 1, 48000, -3.01],
		['-20 dBFS, 48 kHz', 0.1, 1, 48000, -23.01],
		['two channels', 0.1, 2, 48000, -20],
		['22.05 kHz', 0.1, 1, 22050, -23.01],
		['44.1 kHz', 0.1, 1, 44100, -23.01],
		['96 kHz', 0.1, 1, 96000, -23.01],
	])('reads a sine: %s', (_, amp, count, rate, expected) => {
		expect(lufs(Array.from({ length: count }, () => sine(amp, rate)), rate)).toBeCloseTo(expected, 1);
	});

	it('gates out silence around the signal', () => {
		const s = sine(0.1, 48000);
		const padded = new Float32Array(s.length * 3);
		padded.set(s, s.length);
		// Only the edge blocks (partly silent) pull the mean down; the ungated mean would be near -27.8.
		const l = lufs([padded], 48000);
		expect(l).toBeGreaterThan(-23.7);
		expect(l).toBeLessThan(-23);
	});

	it('returns -Infinity for silence and for clips shorter than a block', () => {
		expect(measure([new Float32Array(48000 * 2)], 48000)).toEqual({ lufs: -Infinity, peak: -Infinity });
		expect(lufs([sine(0.5, 48000, 0.2)], 48000)).toBe(-Infinity);
	});

	it('measures the sample peak in dBFS', () => {
		expect(measure([sine(0.5, 48000, 1, 1000)], 48000).peak).toBeCloseTo(-6.02, 1);
	});
});

describe('gainToTarget', () => {
	// [lufs, peak, gain]: -14 LUFS when the peak allows it, else capped so the peak stays at -1 dBFS; 0 for silence.
	it.each([[-20, -12, 6], [-10, -3, -4], [-24, -6, 5], [-Infinity, -Infinity, 0]])('(%d LUFS, %d dBFS) -> %d dB', (l, peak, gain) => {
		expect(gainToTarget({ lufs: l, peak })).toBeCloseTo(gain);
		expect(peak + gainToTarget({ lufs: l, peak })).toBeLessThanOrEqual(-1 + 1e-9);
	});
});
