// Loudness measurement after ITU-R BS.1770-4 / EBU R128. No dependency: pure math on Float32Array channels.

export const TARGET_LUFS = -14;
export const PEAK_CAP_DB = -1;

type Biquad = [b0: number, b1: number, b2: number, a1: number, a2: number];

// K-weighting: a high shelf (+4 dB, head model) then a 38 Hz high-pass, derived for any sample rate like libebur128 does.
function kWeighting(rate: number): Biquad[] {
	const shelf = ((): Biquad => {
		const Vh = 10 ** (3.999843853973347 / 20);
		const Vb = Vh ** 0.4996667741545416;
		const K = Math.tan(Math.PI * 1681.974450955533 / rate);
		const Q = 0.7071752369554196;
		const a0 = 1 + K / Q + K * K;
		return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
	})();
	const high = ((): Biquad => {
		const K = Math.tan(Math.PI * 38.13547087602444 / rate);
		const Q = 0.5003270373238773;
		const a0 = 1 + K / Q + K * K;
		return [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
	})();
	return [shelf, high];
}

function filter(x: Float32Array, stages: Biquad[]): Float64Array {
	let y = Float64Array.from(x);
	for (const [b0, b1, b2, a1, a2] of stages) {
		const out = new Float64Array(y.length);
		let x1 = 0;
		let x2 = 0;
		let y1 = 0;
		let y2 = 0;
		for (let i = 0; i < y.length; i++) {
			const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
			x2 = x1;
			x1 = y[i];
			y2 = y1;
			y1 = v;
			out[i] = v;
		}
		y = out;
	}
	return y;
}

const lufsOf = (energy: number) => -0.691 + 10 * Math.log10(energy);

// Sample peak in dBFS (-Infinity for silence).
export function samplePeak(channels: Float32Array[]): number {
	let m = 0;
	for (const c of channels) for (let i = 0; i < c.length; i++) m = Math.max(m, Math.abs(c[i]));
	return 20 * Math.log10(m);
}

// Integrated loudness in LUFS: 400 ms blocks every 100 ms, absolute gate -70 LUFS, relative gate -10 LU. -Infinity when nothing passes.
export function integratedLoudness(channels: Float32Array[], rate: number): number {
	const stages = kWeighting(rate);
	const squared = channels.map((c) => filter(c, stages).map((v) => v * v));
	const block = Math.round(0.4 * rate);
	const step = Math.round(0.1 * rate);
	const length = channels[0]?.length ?? 0;
	if (length < block) return -Infinity;
	// Prefix sums keep each block O(channels).
	const sums = squared.map((s) => {
		const p = new Float64Array(s.length + 1);
		for (let i = 0; i < s.length; i++) p[i + 1] = p[i] + s[i];
		return p;
	});
	const energies: number[] = [];
	for (let start = 0; start + block <= length; start += step) {
		energies.push(sums.reduce((e, p) => e + (p[start + block] - p[start]) / block, 0));
	}
	const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
	const absolute = energies.filter((e) => e > 0 && lufsOf(e) > -70);
	if (!absolute.length) return -Infinity;
	const relative = absolute.filter((e) => lufsOf(e) > lufsOf(mean(absolute)) - 10);
	return relative.length ? lufsOf(mean(relative)) : -Infinity;
}

// Gain in dB that brings the loudness to the target, lowered so the sample peak stays at or below the cap (no limiter).
export function gainToTarget(lufs: number, peakDb: number, target = TARGET_LUFS, cap = PEAK_CAP_DB): number {
	if (!Number.isFinite(lufs) || !Number.isFinite(peakDb)) return 0;
	return Math.min(target - lufs, cap - peakDb);
}
