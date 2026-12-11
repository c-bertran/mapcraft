import { prune, setKey, type Obj } from './shape';

// 26.x entity predicate: a map of "minecraft:<predicate>" keys (mcdoc EntitySubPredicateMap).
export const PRE = 'minecraft:';
export const FLAGS = ['is_on_fire', 'is_sneaking', 'is_sprinting', 'is_swimming', 'is_baby', 'is_on_ground', 'is_flying', 'is_in_water', 'is_fall_flying'] as const;
export const ENTITY_KEYS = ['location', 'stepping_on', 'distance', 'effects', 'equipment', 'vehicle', 'passenger', 'targeted_entity', 'team', 'components', 'predicates', 'other'] as const;
const KNOWN = new Set(['entity_type', 'nbt', 'flags', ...ENTITY_KEYS].map((k) => PRE + k));

/** The keys this form has no widget for (type_specific/*, movement, slots...), kept as raw JSON. */
export function extraOf(e: Obj | undefined): Obj | undefined {
	return prune(Object.fromEntries(Object.entries(e ?? {}).filter(([k]) => !KNOWN.has(k))));
}

/** Replaces the keys of the raw JSON part, keeps the rest. */
export const withExtra = (e: Obj | undefined, extra: Obj | undefined): Obj | undefined =>
	prune({ ...Object.fromEntries(Object.entries(e ?? {}).filter(([k]) => KNOWN.has(k))), ...extra });

/** The optional predicates by short name (what the "Add condition" menu looks at). */
export const viewOf = (e: Obj | undefined): Obj =>
	({ ...Object.fromEntries(ENTITY_KEYS.map((k) => [k, e?.[PRE + k]])), other: extraOf(e) });

export const setEntity = (e: Obj | undefined, key: string, v: unknown): Obj | undefined => setKey(e, PRE + key, v);
