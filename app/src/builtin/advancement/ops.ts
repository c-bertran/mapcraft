// Pure logic of the advancement editor: ids, tree, reparenting, deletion, text values, flow links. The Vue files only call it.
import type { Advancement, MapData } from '../../core/mapFile.ts';

export type Progress = Extract<Advancement, { kind: 'progress' }>;
export type Detector = Extract<Advancement, { kind: 'detector' }>;
export type Text = Progress['display']['title'];
export type Frame = NonNullable<Progress['display']['frame']>;

export const BACKGROUNDS = ['stone', 'adventure', 'end', 'husbandry', 'nether'].map((n) => `minecraft:gui/advancements/backgrounds/${n}`);

export const nextId = (list: Advancement[]): number => list.reduce((m, a) => Math.max(m, a.id), 0) + 1;

export const newProgress = (list: Advancement[], name: string): Progress => ({
	id: nextId(list), kind: 'progress', name,
	display: { icon: 'minecraft:book', title: name, description: '', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false },
	criteria: [{ name: 'start', trigger: 'impossible' }],
	requirements: 'all'
});

export const newDetector = (list: Advancement[], name: string, trigger: string): Detector => ({
	id: nextId(list), kind: 'detector', name, criteria: [{ name: 'when', trigger }], requirements: 'all'
});

const parentOf = (a: Advancement | undefined) => (a?.kind === 'progress' ? a.parent : undefined);

/** Ids of every progress advancement below `id`, at any depth. */
export function descendants(list: Advancement[], id: number): number[] {
	const out: number[] = [];
	for (let i = -1; i < out.length; i++) {
		const at = i < 0 ? id : out[i];
		for (const a of list) if (a.kind === 'progress' && a.parent === at && !out.includes(a.id)) out.push(a.id);
	}
	return out;
}

/** Progress advancements `id` may take as parent: not itself, not below itself. */
export function parentChoices(list: Advancement[], id: number): Progress[] {
	const below = new Set(descendants(list, id));
	return list.filter((a): a is Progress => a.kind === 'progress' && a.id !== id && !below.has(a.id));
}

/** Sets (or clears, with undefined) the parent. Refuses a cycle or a missing parent; a new child loses its tab background. */
export function reparent(list: Advancement[], id: number, parent: number | undefined): boolean {
	const a = list.find((x) => x.id === id);
	if (a?.kind !== 'progress') return false;
	if (parent !== undefined && !parentChoices(list, id).some((p) => p.id === parent)) return false;
	if (parent === undefined) delete a.parent;
	else { a.parent = parent; delete a.display.background; }
	return true;
}

/** The list without `id` and everything below it. */
export function removeBranch(list: Advancement[], id: number): Advancement[] {
	const gone = new Set([id, ...descendants(list, id)]);
	return list.filter((a) => !gone.has(a.id));
}

/** The list without `id`; its children go to its parent (they become tabs when it was a root). */
export function liftChildren(list: Advancement[], id: number): Advancement[] {
	const up = parentOf(list.find((a) => a.id === id));
	const rest = list.filter((a) => a.id !== id);
	for (const a of rest) if (a.kind === 'progress' && a.parent === id) { if (up === undefined) delete a.parent; else a.parent = up; }
	return rest;
}

export const childrenOf = (list: Advancement[], id: number): number => list.filter((a) => a.kind === 'progress' && a.parent === id).length;

export interface TabNode { adv: Progress; children: TabNode[] }

/** Tabs of the flat list: every root with its tree below, siblings in list order. */
export function buildTabs(list: Advancement[]): TabNode[] {
	const progress = list.filter((a): a is Progress => a.kind === 'progress');
	const build = (a: Progress, seen: Set<number>): TabNode => ({
		adv: a,
		children: progress.filter((c) => c.parent === a.id && !seen.has(c.id)).map((c) => build(c, new Set([...seen, a.id])))
	});
	return progress.filter((a) => a.parent === undefined || !progress.some((p) => p.id === a.parent)).map((a) => build(a, new Set()));
}

// Text <-> styled value (A-D8): a plain string when no style is set, else { text, color?, flags set to true }.
export const FLAGS = ['bold', 'italic', 'underlined', 'strikethrough', 'obfuscated'] as const;
export type Flag = (typeof FLAGS)[number];
export interface TextParts { text: string; color?: string; bold?: boolean; italic?: boolean; underlined?: boolean; strikethrough?: boolean; obfuscated?: boolean }

export const COLORS: Record<string, string> = {
	black: '#000000', dark_blue: '#0000aa', dark_green: '#00aa00', dark_aqua: '#00aaaa', dark_red: '#aa0000', dark_purple: '#aa00aa', gold: '#ffaa00', gray: '#aaaaaa',
	dark_gray: '#555555', blue: '#5555ff', green: '#55ff55', aqua: '#55ffff', red: '#ff5555', light_purple: '#ff55ff', yellow: '#ffff55', white: '#ffffff'
};
export const validColor = (c: string): boolean => c === '' || c in COLORS || /^#[0-9a-fA-F]{6}$/.test(c);
/** CSS colour of a Minecraft colour (name or #rrggbb). */
export const cssColor = (c?: string): string | undefined => (c ? COLORS[c] ?? c : undefined);

export const readText = (v: Text): TextParts => (typeof v === 'string' ? { text: v } : { ...v });

export function writeText(p: TextParts): Text {
	const style: Omit<TextParts, 'text'> = {};
	if (p.color) style.color = p.color;
	for (const f of FLAGS) if (p[f]) style[f] = true;
	return Object.keys(style).length ? { text: p.text, ...style } : p.text;
}

export const plainText = (v: Text): string => (typeof v === 'string' ? v : v.text);

/** "inventory_changed" -> "Inventory changed". */
export const humanize = (id: string): string => { const s = id.replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };

// Flow links. Nodes are read loosely: another module owns the node types `advancement.done / has / set`.
type FlowUse = { flow: NonNullable<MapData['flows']>[number]; node: NonNullable<MapData['flows']>[number]['nodes'][number] };
const uses = (map: MapData): FlowUse[] => (map.flows ?? []).flatMap((flow) => flow.nodes.map((node) => ({ flow, node })));

/** Flows whose event node is *advancement done* on this id. */
export const flowsListening = (map: MapData, id: number): FlowUse[] => uses(map).filter((u) => u.node.type === 'advancement.done' && u.node.with.advancement === id);

/** Flows that test or grant this id. */
export const flowsUsing = (map: MapData, id: number): FlowUse[] =>
	uses(map).filter((u) => (u.node.type === 'advancement.has' || u.node.type === 'advancement.set') && u.node.with.advancement === id);

/** Number of distinct flows listening, per advancement id. */
export function listenerCounts(map: MapData): Map<number, number> {
	const out = new Map<number, number>();
	for (const a of map.advancements) out.set(a.id, new Set(flowsListening(map, a.id).map((u) => u.flow.id)).size);
	return out;
}
