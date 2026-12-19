import type { MapData } from '../mapFile.ts';

export type Pos = { x: number; y: number; z: number };
export type Who = { kind: 'activator' | 'all' | 'nearest' | 'zone' | 'selector'; zone?: number; selector?: string };
export type Val = string | number | boolean | Pos | Who;
export type With = Record<string, Val>;

type FieldKind = 'zone' | 'npc' | 'cutscene' | 'cutscene_event' | 'advancement' | 'criterion' | 'sound' | 'music' | 'flag' | 'flow' | 'int' | 'number'
	| 'text' | 'command' | 'item' | 'entity' | 'effect' | 'gamemode' | 'select' | 'pos' | 'who' | 'bool';

// options: the values of a select, or the sound kinds allowed for a sound
// min, max: the bounds of an int
export interface FieldDef { key: string; kind: FieldKind; default?: Val; options?: string[]; min?: number; max?: number }

export type Module = 'zone' | 'npc' | 'cutscene' | 'advancement' | 'sound' | 'player' | 'flow' | 'map' | 'raw';
export type Activator = 'player' | 'entity' | 'none';

export interface Ctx {
	map: MapData;
	flow: number;
	node: number;
	result: string;
}

export interface NodeDef {
	type: string;
	module: Module;
	kind: 'event' | 'condition' | 'action';
	activator?: Activator;
	needs?: 'player';
	fields: FieldDef[];
	tag?(w: With): string | undefined;
	compile?(w: With, ctx: Ctx): string[];
	check?(w: With, map: MapData): string | undefined;
}

export const str = (w: With, k: string): string => String(w[k] ?? '');
export const num = (w: With, k: string): number => Number(w[k] ?? 0);
export const flag = (w: With, k: string): boolean => w[k] === true;
export const pos = (w: With, k: string): Pos => w[k] as Pos;
export const whoOf = (w: With, k = 'who'): Who => w[k] as Who;

export const ident = (s: string): string => s.replace(/[^A-Za-z0-9_.+-]/g, '');
export const snbt = (s: string): string => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n')}"`;

// Always a decimal point: positions given to tp/positioned must not be shifted by +0.5
export const dec = (n: number): string => {
	const s = String(Number(n.toFixed(4)) + 0);
	return s.includes('.') ? s : `${s}.0`;
};

export function runAs(who: Who, cmd: string): string {
	switch (who.kind) {
		case 'all': return `execute as @a at @s run ${cmd}`;
		case 'nearest': return `execute as @p at @s run ${cmd}`;
		case 'zone': return `execute as @a[tag=mc.z.${who.zone}] at @s run ${cmd}`;
		case 'selector': return `execute as ${(who.selector ?? '').replace(/\s+/g, ' ').trim()} at @s run ${cmd}`;
		default: return cmd;
	}
}
