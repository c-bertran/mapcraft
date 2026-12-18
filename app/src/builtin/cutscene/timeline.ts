export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
export const snapToTick = (time: number) => Math.round(time * 20) / 20;
// A new key never lands on another one: push it 1 s later until the slot is free
export const freeTime = (keys: readonly { t: number }[], time: number) => {
	let t = snapToTick(time);
	while (keys.some((k) => snapToTick(k.t) === t)) t = snapToTick(t + 1);
	return t;
};
export const rulerStep = (pixelsPerSecond: number) => pixelsPerSecond >= 140 ? 0.25 : pixelsPerSecond >= 60 ? 0.5 : 1;
export const isModelId = (id: string) => /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id);

type InstantLabel = { t: number; name: string; flip?: boolean };

export function stackLabels<T extends InstantLabel>(labels: readonly T[], pixelsPerSecond: number): { label: T; line: 0 | 1 }[] {
	const ends = [-Infinity, -Infinity];
	return [...labels].sort((a, b) => a.t - b.t).map((label) => {
		const width = label.name.length * 7 + 16;
		const x = label.t * pixelsPerSecond;
		const left = label.flip ? x - width : x;
		const line = ends[0] < left ? 0 : 1;
		ends[line] = left + width;
		return { label, line };
	});
}

export const CAMERA_COLOR = 'var(--kind-cut)';
export const EVENT_COLOR = 'var(--gold)';
export const DIALOGUE_COLOR = 'var(--kind-trg)';
export const SOUND_COLOR = 'var(--kind-adv)';
const ACTOR_COLORS = ['var(--accent)', 'var(--kind-trg)', 'var(--kind-adv)', 'var(--kind-rec)'];
export const actorColor = (index: number) => ACTOR_COLORS[index % ACTOR_COLORS.length];

export const fmt = (t: number) => String(Number(t.toFixed(2)));
export const endOr = (value: string | number) => value === '' || !Number.isFinite(Number(value)) ? 'end' as const : Number(value);
