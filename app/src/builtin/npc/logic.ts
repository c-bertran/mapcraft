import type { MapData } from '@/app/core/mapFile';

export type Npc = NonNullable<MapData['npcs']>[number];
export type Line = Npc['lines'][number];
export type Choice = Line['choices'][number];
export type Cond = NonNullable<Choice['when']>;
export type Effect = Line['effects'][number];
export type Refs = { flags: string[]; flows: { id: number; name: string }[]; cutscenes: { id: number; name: string }[] };

export const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((x) => x.id)) + 1;

export const newNpc = (id: number, name: string, at: [number, number, number]): Npc => ({
	id, name, skin: { type: 'player', name: 'Steve' }, x: at[0], y: at[1], z: at[2], rx: 0, look: true, glow: true, cinematic: true, entries: [], lines: [],
});

export const refsOf = (map: MapData): Refs => ({
	flags: (map.flags ?? []).map((f) => f.name),
	flows: (map.flows ?? []).map((f) => ({ id: f.id, name: f.name })),
	cutscenes: map.cutscenes.map((c) => ({ id: c.id, name: c.name })),
});

/** A fresh effect of `type` pointing at the first existing target, or nothing when there is none. */
export function newEffect(type: Effect['type'], refs: Refs): Effect | undefined {
	if (type === 'flag') return refs.flags.length ? { type, flag: refs.flags[0], op: 'set', value: 1 } : undefined;
	if (type === 'flow') return refs.flows.length ? { type, flow: refs.flows[0].id } : undefined;
	return refs.cutscenes.length ? { type, cutscene: refs.cutscenes[0].id } : undefined;
}

/** Removes a line and every reference to it (entries, next, choice next). */
export function removeLine(npc: Npc, id: number) {
	npc.lines = npc.lines.filter((l) => l.id !== id);
	npc.entries = npc.entries.filter((e) => e.line !== id);
	for (const l of npc.lines) {
		if (l.next === id) delete l.next;
		for (const c of l.choices) if (c.next === id) delete c.next;
	}
}

/** Removes an NPC and the cutscene actors that were bound to it. */
export function removeNpc(map: MapData, id: number) {
	map.npcs = (map.npcs ?? []).filter((n) => n.id !== id);
	for (const c of map.cutscenes) for (const a of c.actors) if (a.npc === id) delete a.npc;
}

/** An unset optional key is removed, not stored as undefined. */
export function opt<T extends object, K extends keyof T>(o: T, key: K, value: T[K] | undefined) {
	if (value === undefined) delete o[key];
	else o[key] = value;
}

const clip = (s: string) => (s.length > 32 ? `${s.slice(0, 32)}…` : s);
export const lineOptions = (npc: Npc) => npc.lines.map((l) => ({ value: l.id, label: `#${l.id} ${clip(l.text)}` }));

export function move<T>(list: T[], i: number, by: -1 | 1) {
	const j = i + by;
	if (j < 0 || j >= list.length) return;
	[list[i], list[j]] = [list[j], list[i]];
}
