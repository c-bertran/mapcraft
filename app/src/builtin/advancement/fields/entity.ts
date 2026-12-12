import { prune, type Obj } from './shape';

export const PRE = 'minecraft:';
export const FLAGS = ['is_on_fire', 'is_sneaking', 'is_sprinting', 'is_swimming', 'is_baby', 'is_on_ground', 'is_flying', 'is_in_water', 'is_fall_flying'];
const KNOWN = new Set([
	'entity_type', 'nbt', 'flags', 'location', 'stepping_on', 'distance', 'effects', 'equipment', 'vehicle', 'passenger', 'targeted_entity', 'team', 'components', 'predicates'
].map((k) => PRE + k));

// The keys without a widget (type_specific/*, movement, slots...) are kept as raw JSON.
export const extraOf = (e: Obj | undefined): Obj | undefined =>
	prune(Object.fromEntries(Object.entries(e ?? {}).filter(([k]) => !KNOWN.has(k))));

export const withExtra = (e: Obj | undefined, extra: Obj | undefined): Obj | undefined =>
	prune({ ...Object.fromEntries(Object.entries(e ?? {}).filter(([k]) => KNOWN.has(k))), ...extra });
