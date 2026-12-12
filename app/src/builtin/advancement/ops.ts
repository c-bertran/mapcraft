import type { Advancement, MapData } from '../../core/mapFile.ts';

export type Progress = Extract<Advancement, { kind: 'progress' }>;
export type Detector = Extract<Advancement, { kind: 'detector' }>;
export type Text = Progress['display']['title'];
export type Frame = NonNullable<Progress['display']['frame']>;

export const BACKGROUNDS = ['stone', 'adventure', 'end', 'husbandry', 'nether'].map((n) => `minecraft:gui/advancements/backgrounds/${n}`);

export const nextId = (list: Advancement[]): number => list.reduce((m, a) => Math.max(m, a.id), 0) + 1;

export const newProgress = (list: Advancement[], name: string): Progress => ({
	id: nextId(list),
	kind: 'progress',
	name,
	display: { icon: 'minecraft:book', title: name, description: '', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false },
	criteria: [{ name: 'start', trigger: 'impossible' }],
	requirements: 'all'
});

export const newDetector = (list: Advancement[], name: string, trigger: string): Detector => ({
	id: nextId(list), kind: 'detector', name, criteria: [{ name: 'when', trigger }], requirements: 'all'
});

const progressOf = (list: Advancement[]) => list.filter((a): a is Progress => a.kind === 'progress');
const childrenIds = (list: Advancement[], id: number) => progressOf(list).filter((a) => a.parent === id).map((a) => a.id);

export function descendants(list: Advancement[], id: number): number[] {
	const out: number[] = [];
	for (let i = -1; i < out.length; i++) {
		const kids = childrenIds(list, i < 0 ? id : out[i]);
		out.push(...kids.filter((k) => !out.includes(k)));
	}
	return out;
}

export function parentChoices(list: Advancement[], id: number): Progress[] {
	const below = new Set(descendants(list, id));
	return progressOf(list).filter((a) => a.id !== id && !below.has(a.id));
}

// A new child loses its tab background.
export function reparent(list: Advancement[], id: number, parent: number | undefined): boolean {
	const a = list.find((x) => x.id === id);
	if (a?.kind !== 'progress') return false;
	if (parent !== undefined && !parentChoices(list, id).some((p) => p.id === parent)) return false;
	if (parent === undefined) {
		delete a.parent;
	} else {
		a.parent = parent;
		delete a.display.background;
	}
	return true;
}

export function removeBranch(list: Advancement[], id: number): Advancement[] {
	const gone = new Set([id, ...descendants(list, id)]);
	return list.filter((a) => !gone.has(a.id));
}

export function liftChildren(list: Advancement[], id: number): Advancement[] {
	const up = progressOf(list).find((a) => a.id === id)?.parent;
	for (const a of progressOf(list)) {
		if (a.parent !== id) continue;
		if (up === undefined) delete a.parent;
		else a.parent = up;
	}
	return list.filter((a) => a.id !== id);
}

export const childrenOf = (list: Advancement[], id: number): number => childrenIds(list, id).length;

export interface TabNode { adv: Progress, children: TabNode[] }

export function buildTabs(list: Advancement[]): TabNode[] {
	const progress = progressOf(list);
	const build = (a: Progress, seen: Set<number>): TabNode => ({
		adv: a,
		children: progress.filter((c) => c.parent === a.id && !seen.has(c.id)).map((c) => build(c, new Set([...seen, a.id])))
	});
	return progress.filter((a) => a.parent === undefined || !progress.some((p) => p.id === a.parent)).map((a) => build(a, new Set()));
}

export const FLAGS = ['bold', 'italic', 'underlined', 'strikethrough', 'obfuscated'] as const;
export type Flag = (typeof FLAGS)[number];
export interface TextParts { text: string, color?: string, bold?: boolean, italic?: boolean, underlined?: boolean, strikethrough?: boolean, obfuscated?: boolean }

export const COLORS: Record<string, string> = {
	black: '#000000', dark_blue: '#0000aa', dark_green: '#00aa00', dark_aqua: '#00aaaa', dark_red: '#aa0000', dark_purple: '#aa00aa', gold: '#ffaa00', gray: '#aaaaaa',
	dark_gray: '#555555', blue: '#5555ff', green: '#55ff55', aqua: '#55ffff', red: '#ff5555', light_purple: '#ff55ff', yellow: '#ffff55', white: '#ffffff'
};
export const validColor = (c: string): boolean => c === '' || c in COLORS || /^#[0-9a-fA-F]{6}$/.test(c);
export const cssColor = (c?: string): string | undefined => (c ? COLORS[c] ?? c : undefined);

export const readText = (v: Text): TextParts => (typeof v === 'string' ? { text: v } : { ...v });
export const plainText = (v: Text): string => (typeof v === 'string' ? v : v.text);

// A plain string when no style is set, else { text, color?, flags set to true }.
export function writeText(p: TextParts): Text {
	const style: Omit<TextParts, 'text'> = {};
	if (p.color) style.color = p.color;
	for (const f of FLAGS) if (p[f]) style[f] = true;
	return Object.keys(style).length ? { text: p.text, ...style } : p.text;
}

export function humanize(id: string): string {
	const s = id.replace(/_/g, ' ');
	return s.charAt(0).toUpperCase() + s.slice(1);
}

type FlowUse = { flow: NonNullable<MapData['flows']>[number], node: NonNullable<MapData['flows']>[number]['nodes'][number] };

const usesOf = (map: MapData, id: number, types: string[]): FlowUse[] =>
	(map.flows ?? [])
		.flatMap((flow) => flow.nodes.map((node) => ({ flow, node })))
		.filter((u) => types.includes(u.node.type) && u.node.with.advancement === id);

export const flowsListening = (map: MapData, id: number) => usesOf(map, id, ['advancement.done']);
export const flowsUsing = (map: MapData, id: number) => usesOf(map, id, ['advancement.has', 'advancement.set']);

export const listenerCounts = (map: MapData): Map<number, number> =>
	new Map(map.advancements.map((a) => [a.id, new Set(flowsListening(map, a.id).map((u) => u.flow.id)).size]));
