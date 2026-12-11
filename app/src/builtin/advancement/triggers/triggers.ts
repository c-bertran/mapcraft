// Advancement triggers per Minecraft version and the top-level `conditions` fields of each, with a widget kind.
// Generated from vanilla-mcdoc by scripts/gen-adv-triggers.ts (the <version>.json files); never edit those by hand.
import { LATEST_VERSION } from '../../../core/versions.ts';
import t263 from './26.3.json' with { type: 'json' };
import t264 from './26.4.json' with { type: 'json' };

export type CondKind =
	| 'entity' | 'block_use' | 'location' | 'blocks' | 'state' | 'int' | 'int_range' | 'range' | 'item' | 'potion'
	| 'dimension' | 'recipes' | 'recipe' | 'effects' | 'damage' | 'damage_type' | 'distance' | 'loot_tables' | 'slots';

export interface CondField { key: string; kind: CondKind; list?: boolean; required?: boolean }

const ALL: Record<string, Record<string, CondField[]>> = {
	'26.4': t264.triggers as Record<string, CondField[]>,
	'26.3': t263.triggers as Record<string, CondField[]>,
};

/** Triggers (name without `minecraft:`) of a version; an unknown version falls back to the latest. */
export const triggersOf = (version: string): Record<string, CondField[]> => ALL[version] ?? ALL[LATEST_VERSION];

/** Keys of a trigger that hold entity predicates (list or not), which the generator wraps as predicates. */
export const entityKeys = (trigger: string, version: string): string[] =>
	(triggersOf(version)[trigger] ?? []).filter((f) => f.kind === 'entity').map((f) => f.key);
