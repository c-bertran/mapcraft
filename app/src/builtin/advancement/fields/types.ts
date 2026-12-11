import type { Range } from './range';

// The game's own JSON shapes (26.x) edited by the fields.
export type Ids = string | string[];
export type State = Record<string, string | { min?: string, max?: string }>;
export type Item = { items?: Ids, count?: Range, components?: Record<string, unknown>, predicates?: Record<string, unknown> };
export type Enchantment = { enchantments?: Ids, levels?: Range };
export type Block = { blocks?: Ids, state?: State, nbt?: string };
export type Fluid = { fluids?: Ids, state?: State };
export type Light = { light?: Range };
export type Distance = { x?: Range, y?: Range, z?: Range, horizontal?: Range, absolute?: Range };
export type Location = {
	block?: Block, biomes?: Ids, structures?: Ids, dimension?: string, position?: Distance,
	fluid?: Fluid, light?: Light, smokey?: boolean, can_see_sky?: boolean
};
export type Entity = Record<string, unknown>;
export type MobEffect = { amplifier?: Range, duration?: Range, ambient?: boolean, visible?: boolean };
export type Effects = Record<string, MobEffect>;
export const SLOTS = ['head', 'chest', 'legs', 'feet', 'mainhand', 'offhand', 'body', 'saddle'] as const;
export type Equipment = Partial<Record<typeof SLOTS[number], Item>>;
export type Damage = { dealt?: Range, taken?: Range, blocked?: boolean, source_entity?: Entity, type?: DamageSource };
export type DamageSource = { tags?: { id: Ids, expected: boolean }[], source_entity?: Entity, direct_entity?: Entity, is_direct?: boolean };
export type Slots = { occupied?: Range, full?: Range, empty?: Range };
