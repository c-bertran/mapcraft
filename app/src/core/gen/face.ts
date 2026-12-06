import type { MapData } from '../mapFile.ts';

type Cutscene = MapData['cutscenes'][number];
type Actor = Cutscene['actors'][number];
// A line with its voice resolved (resolveDialogue): text and duration always set.
type Dialogue = NonNullable<Cutscene['dialogue']>[number] & { text: string; duration: number };
type Shape = 'closed' | 'open' | 'wide';

const TPS = 20;
const BLINK = 3;
const JITTER = [0, 5, -3, 7, -6, 2, -4, 6];

const shapeOf = (ch: string): Shape => 'ao'.includes(ch) ? 'wide' : 'eiuy'.includes(ch) ? 'open' : 'closed';

/** Mouth shape changes while `text` is spoken from tick `start` for `ticks`: one shape per character, accents read as their base letter. */
export function lipShapes(text: string, start: number, ticks: number): { t: number; shape: Shape }[] {
	const chars = [...text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()];
	if (!chars.length || ticks < 2) return [];
	const out: { t: number; shape: Shape }[] = [];
	let run: Shape = 'closed';
	chars.forEach((ch, i) => {
		const shape = shapeOf(ch), t = start + Math.floor(i * ticks / chars.length);
		if (shape === run) return;
		run = shape;
		const prev = out.at(-1);
		if (t >= start + ticks || (prev ? t < prev.t + 2 : shape === 'closed')) return;
		out.push({ t, shape });
	});
	if (out.length && out.at(-1)!.shape !== 'closed') out.push({ t: start + ticks, shape: 'closed' });
	return out;
}

/** Start ticks of the blinks (each 3 ticks long) every `blink` seconds, nudged by a fixed jitter table so they are not metronomic. */
export function blinkTicks(blink: number, from: number, to: number, seed: number): number[] {
	const period = Math.round(blink * TPS);
	if (blink <= 0 || period < 8) return [];
	const cap = Math.floor(period / 4), out: number[] = [];
	for (let k = 1; from + k * period - cap <= to; k++) {
		const t = from + k * period + Math.max(-cap, Math.min(cap, JITTER[(k + seed) % 8]));
		if (t + BLINK <= to) out.push(t);
	}
	return out;
}

/** Item model to show at each tick of the actor's window: blinks, then lips of its dialogue lines, then the keys, which always win. Only the entries on rig part `part` count (undefined: the part-less ones). */
export function faceChanges(a: Actor, lines: Dialogue[], from: number, to: number, part?: string): Map<number, string> {
	const face = a.face, all = new Map<number, string>();
	if (!face) return all;
	const spans: [number, number][] = [];
	const lips = face.lips?.part === part ? face.lips : undefined, eyes = face.eyes?.part === part ? face.eyes : undefined;
	if (lips) for (const d of lines) {
		if (d.actor !== a.id) continue;
		const start = Math.round(d.t * TPS), ticks = Math.round(d.duration * TPS);
		spans.push([start, start + ticks]);
		for (const s of lipShapes(d.text, start, ticks)) all.set(s.t, lips[s.shape]);
	}
	if (eyes) for (const b of blinkTicks(face.blink, from, to, a.id)) {
		if (lips && spans.some(([s, e]) => b <= e && s <= b + BLINK)) continue;
		all.set(b, eyes.closed).set(b + BLINK, eyes.open);
	}
	for (const k of face.keys) if (k.part === part) all.set(Math.round(k.t * TPS), k.model);
	const out = new Map<number, string>();
	let last: string | undefined;
	for (const [t, model] of [...all].sort((x, y) => x[0] - y[0])) {
		if (t < from || t > to || model === last) continue;
		out.set(t, last = model);
	}
	return out;
}
