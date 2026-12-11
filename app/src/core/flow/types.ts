import type { MapData } from '../mapFile.ts';

export type Pos = { x: number; y: number; z: number };
export type Who = { kind: 'activator' | 'all' | 'nearest' | 'zone' | 'selector'; zone?: number; selector?: string };
export type Val = string | number | boolean | Pos | Who;
export type With = Record<string, Val>;

export const FIELD_KINDS = ['zone', 'cutscene', 'cutscene_event', 'advancement', 'criterion', 'sound', 'music', 'flag', 'flow', 'int', 'number', 'text', 'command', 'item', 'entity', 'effect', 'gamemode', 'select', 'pos', 'who', 'bool'] as const;
export type FieldKind = typeof FIELD_KINDS[number];
// options: the values of a select; for a sound, the sound kinds allowed; for a music, nothing.
// cutscene_event: an event id of the cutscene the node's `cutscene` field names; criterion: a criterion name of its `advancement` field ('' = the whole advancement).
export interface FieldDef { key: string; kind: FieldKind; default?: Val; options?: string[] }

export const MODULES = ['zone', 'cutscene', 'advancement', 'sound', 'player', 'flow', 'map', 'raw'] as const;
export type Module = typeof MODULES[number];
export type Activator = 'player' | 'entity' | 'none';

export interface Ctx {
	map: MapData;
	flow: number;
	node: number;
	/** Conditions: the score holder (`#c<flow>_<node> MC_Flow`) the compiled lines must set to 1 (yes) or 0 (no). */
	result: string;
}

export interface NodeDef {
	type: string; // 'cutscene.play': the contract with the UI, which translates `type` and the field keys
	module: Module;
	kind: 'event' | 'condition' | 'action';
	activator?: Activator; // events: what @s is when the flow runs
	needs?: 'player'; // conditions: they read the activator, so it must be a player
	fields: FieldDef[];
	/** Events: the function tag under `on/` the flow listens to; none = the flow is only called. */
	tag?(w: With): string | undefined;
	/** Conditions and actions: the mcfunction lines, as the activator at its position. */
	compile?(w: With, ctx: Ctx): string[];
	/** A problem code (the UI translates it) the registry cannot see on its own. */
	check?(w: With, map: MapData): string | undefined;
}

export const str = (w: With, k: string): string => String(w[k] ?? '');
export const num = (w: With, k: string): number => Number(w[k] ?? 0);
export const flag = (w: With, k: string): boolean => w[k] === true;
export const pos = (w: With, k: string): Pos => w[k] as Pos;
export const whoOf = (w: With, k = 'who'): Who => w[k] as Who;

/** The value of a field in the way every ident (tag, objective) is written in a command: nothing outside this set. */
export const ident = (s: string): string => s.replace(/[^A-Za-z0-9_.+-]/g, '');
/** One line of text as an SNBT string. */
export const snbt = (s: string): string => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n')}"`;
// Always a decimal point: positions given to tp/positioned must not be shifted by +0.5.
export const dec = (n: number): string => { const s = String(Number(n.toFixed(4)) + 0); return s.includes('.') ? s : `${s}.0`; };

/** `cmd` run as the targets of a `who`: the activator is the executor already. */
export function runAs(who: Who, cmd: string): string {
	switch (who.kind) {
		case 'all': return `execute as @a at @s run ${cmd}`;
		case 'nearest': return `execute as @p at @s run ${cmd}`;
		case 'zone': return `execute as @a[tag=mc.z.${who.zone}] at @s run ${cmd}`;
		case 'selector': return `execute as ${(who.selector ?? '').replace(/\s+/g, ' ').trim()} at @s run ${cmd}`;
		default: return cmd;
	}
}
