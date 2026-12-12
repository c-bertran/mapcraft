import type { MapData } from '../mapFile.ts';

type Cutscene = MapData['cutscenes'][number];
type Actor = Cutscene['actors'][number];
type Dialogue = NonNullable<Cutscene['dialogue']>[number] & { text: string; duration: number };
type Shape = 'closed' | 'open' | 'wide';

const TPS = 20;
const BLINK = 3;
const JITTER = [0, 5, -3, 7, -6, 2, -4, 6];

const shapeOf = (ch: string): Shape => 'ao'.includes(ch) ? 'wide' : 'eiuy'.includes(ch) ? 'open' : 'closed';

/** One mouth shape per character; accents read as their base letter. */
export function lipShapes(text: string, start: number, ticks: number): { t: number; shape: Shape }[] {
	const chars = [...text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()];
	if (!chars.length || ticks < 2) return [];
	const out: { t: number; shape: Shape }[] = [];
	let run: Shape = 'closed';
	chars.forEach((ch, i) => {
		const shape = shapeOf(ch);
		const t = start + Math.floor(i * ticks / chars.length);
		if (shape === run) return;
		run = shape;
		const prev = out.at(-1);
		if (t >= start + ticks || (prev ? t < prev.t + 2 : shape === 'closed')) return;
		out.push({ t, shape });
	});
	if (out.length && out.at(-1)!.shape !== 'closed') out.push({ t: start + ticks, shape: 'closed' });
	return out;
}

/** Blink starts every `blink` seconds, nudged by a fixed jitter table so they are not metronomic. */
export function blinkTicks(blink: number, from: number, to: number, seed: number): number[] {
	const period = Math.round(blink * TPS);
	if (blink <= 0 || period < 8) return [];
	const cap = Math.floor(period / 4);
	const out: number[] = [];
	for (let k = 1; from + k * period - cap <= to; k++) {
		const t = from + k * period + Math.max(-cap, Math.min(cap, JITTER[(k + seed) % 8]));
		if (t + BLINK <= to) out.push(t);
	}
	return out;
}

/** Item model per tick: blinks, then lips, then the keys, which win. Only the entries of rig part `part` count. */
export function faceChanges(a: Actor, lines: Dialogue[], from: number, to: number, part?: string): Map<number, string> {
	const face = a.face;
	const all = new Map<number, string>();
	if (!face) return all;
	const spans: [number, number][] = [];
	const lips = face.lips?.part === part ? face.lips : undefined;
	const eyes = face.eyes?.part === part ? face.eyes : undefined;
	for (const d of lips ? lines : []) {
		if (d.actor !== a.id) continue;
		const start = Math.round(d.t * TPS);
		const ticks = Math.round(d.duration * TPS);
		spans.push([start, start + ticks]);
		for (const s of lipShapes(d.text, start, ticks)) all.set(s.t, lips![s.shape]);
	}
	for (const b of eyes ? blinkTicks(face.blink, from, to, a.id) : []) {
		if (lips && spans.some(([s, e]) => b <= e && s <= b + BLINK)) continue;
		all.set(b, eyes!.closed).set(b + BLINK, eyes!.open);
	}
	for (const k of face.keys) {
		if (k.part === part) all.set(Math.round(k.t * TPS), k.model);
	}
	const out = new Map<number, string>();
	let last: string | undefined;
	for (const [t, model] of [...all].sort((x, y) => x[0] - y[0])) {
		if (t < from || t > to || model === last) continue;
		last = model;
		out.set(t, model);
	}
	return out;
}
