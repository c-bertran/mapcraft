export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);
export const timeToX = (time: number, pixelsPerSecond: number): number => time * pixelsPerSecond;
export const xToTime = (x: number, pixelsPerSecond: number): number => x / pixelsPerSecond;
export const snapToTick = (time: number): number => Math.round(time * 20) / 20;
export const rulerStep = (pixelsPerSecond: number): number => pixelsPerSecond >= 140 ? 0.25 : pixelsPerSecond >= 60 ? 0.5 : 1;

export type InstantLabel = { t: number; name: string; flip?: boolean };

// Place overlapping labels on the second line, like the timeline mockup.
export function stackLabels<T extends InstantLabel>(labels: readonly T[], pixelsPerSecond: number): { label: T; line: 0 | 1 }[] {
	const ends = [-Infinity, -Infinity];
	return [...labels].sort((a, b) => a.t - b.t).map((label) => {
		const x = timeToX(label.t, pixelsPerSecond);
		const width = label.name.length * 7 + 16;
		const left = label.flip ? x - width : x;
		const line = ends[0] < left ? 0 : 1;
		ends[line] = left + width;
		return { label, line };
	});
}

// Track colours (CSS tokens): the camera, then actors in turn, events
export const CAMERA_COLOR = 'var(--kind-cut)';
export const EVENT_COLOR = 'var(--gold)';
export const DIALOGUE_COLOR = 'var(--kind-trg)';
export const SOUND_COLOR = 'var(--kind-adv)';
const ACTOR_COLORS = ['var(--accent)', 'var(--kind-trg)', 'var(--kind-adv)', 'var(--kind-rec)'];
export const actorColor = (index: number): string => ACTOR_COLORS[index % ACTOR_COLORS.length];

// Item model id of a face, same rule as the map schema
export const isModelId = (id: string) => /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id);
