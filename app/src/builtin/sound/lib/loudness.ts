// Loudness after ITU-R BS.1770-4 / EBU R128. The constants are libebur128's, which derives the K-weighting (+4 dB high shelf, then a 38 Hz high-pass
// whose numerator is not scaled by a0) for any sample rate.
export interface Level { lufs: number, peak: number }
const kWeighting = (rate: number) => {
	const vh = 10 ** (3.999843853973347 / 20);
	const vb = vh ** 0.4996667741545416;
	const stage = (f: number, q: number, num: (k: number, q: number, a0: number) => number[]) => {
		const k = Math.tan(Math.PI * f / rate);
		const a0 = 1 + k / q + k * k;
		return [...num(k, q, a0), 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0];
	};
	return [
		stage(1681.974450955533, 0.7071752369554196, (k, q, a0) => [(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0]),
		stage(38.13547087602444, 0.5003270373238773, () => [1, -2, 1]),
	];
};
const lufsOf = (energy: number) => -0.691 + 10 * Math.log10(energy);
const mean = (list: Float64Array) => list.reduce((a, b) => a + b, 0) / list.length;
// Sample peak (dBFS) and integrated loudness (LUFS: 400 ms blocks every 100 ms, gated at -70 LUFS then 10 LU under the mean). -Infinity if nothing counts.
export function measure(channels: Float32Array[], rate: number): Level {
	const power = new Float64Array(channels[0]?.length ?? 0);
	for (const c of channels) {
		const y = Float64Array.from(c);
		for (const [b0, b1, b2, a1, a2] of kWeighting(rate)) {
			for (let i = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; i < y.length; i++) {
				const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
				x2 = x1; x1 = y[i]; y2 = y1; y1 = v; y[i] = v;
			}
		}
		y.forEach((v, i) => { power[i] += v * v; });
	}
	const [block, step] = [0.4, 0.1].map((s) => Math.round(s * rate));
	const energies = Float64Array.from({ length: Math.floor((power.length - block) / step) + 1 }, (_, n) => mean(power.subarray(n * step, n * step + block)));
	const absolute = energies.filter((e) => lufsOf(e) > -70);
	const gate = lufsOf(mean(absolute)) - 10;
	const relative = absolute.filter((e) => lufsOf(e) > gate);
	return { lufs: relative.length ? lufsOf(mean(relative)) : -Infinity, peak: 20 * Math.log10(Math.max(0, ...channels.map((c) => c.reduce((m, x) => Math.max(m, Math.abs(x)), 0)))) };
}
export const gainToTarget = ({ lufs, peak }: Level) => (Number.isFinite(lufs) && Number.isFinite(peak) ? Math.min(-14 - lufs, -1 - peak) : 0);
