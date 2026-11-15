import registries from '@/app/core/data/registries.json';

type Kind = 'block' | 'item' | 'entity_type' | 'enchantment' | 'mob_effect';

/** Vanilla ids of the running game version (registries.json), without the minecraft: prefix. */
export const registry = (...kinds: Kind[]): string[] =>
	[...new Set(kinds.flatMap((k) => registries[k] as string[]))].map((id) => id.replace(/^minecraft:/, ''));

/** The 26.x predicates take one string for "an id or a #tag": the editor shows an id select and a tag input. */
export const splitIdOrTag = (v: string | null | undefined): { id: string | null, tag: string } =>
	v?.startsWith('#') ? { id: null, tag: v.slice(1) } : { id: v || null, tag: '' };
