import {
	readFurnace, readSmithing, readStonecutter, readTable, readType,
	writeFurnace, writeSmithing, writeStonecutter, writeTable
} from '@/app/core/gen/recipe';

/**
 * furnace: smelting
 * blast_furnace: blasting
 * campfire: campfire_cooking
 * smoker: smoking
 */
export type typeFurnace = 'minecraft:smelting' | 'minecraft:blasting' | 'minecraft:campfire_cooking' | 'minecraft:smoking';
export type typeStoneCutter = 'minecraft:stonecutting';
export type typeSmithing = 'minecraft:smithing'; // UI name; the file holds smithing_transform
export type Station = typeFurnace | typeStoneCutter | typeSmithing | 'crafting' | 'player';

/** How a station lays out its slots on the canvas. */
export type Layout = 'grid2' | 'grid3' | 'furnace' | 'stonecutter' | 'smithing';

export interface StationInfo { type: Station, label: string, image: string, layout: Layout }
export const STATIONS: readonly StationInfo[] = [
	{ type: 'player', label: 'grid2', image: 'player.png', layout: 'grid2' },
	{ type: 'crafting', label: 'grid3', image: 'block/crafting_table.webp', layout: 'grid3' },
	{ type: 'minecraft:smelting', label: 'furnace', image: 'block/furnace.webp', layout: 'furnace' },
	{ type: 'minecraft:blasting', label: 'blast', image: 'block/blast_furnace.webp', layout: 'furnace' },
	{ type: 'minecraft:campfire_cooking', label: 'campfire', image: 'block/campfire.webp', layout: 'furnace' },
	{ type: 'minecraft:smoking', label: 'smoker', image: 'block/smoker.webp', layout: 'furnace' },
	{ type: 'minecraft:stonecutting', label: 'stonecutter', image: 'block/stonecutter.webp', layout: 'stonecutter' },
	{ type: 'minecraft:smithing', label: 'smithing', image: 'block/smithing_table.webp', layout: 'smithing' }
];
/** An unknown type opens like a furnace (as it always did). */
export const stationOf = (type: string): StationInfo => STATIONS.find((s) => s.type === type) ?? { ...STATIONS[2], type: type as Station };

/** Slots per layout, inputs first and the result last. */
export const SLOTS: Record<Layout, number> = { grid2: 5, grid3: 10, furnace: 2, stonecutter: 2, smithing: 4 };

/** The recipe being edited, whatever its station. `slots` hold item ids ('' = empty). */
export interface Draft {
	station: Station,
	name: string,
	group: string,
	slots: string[],
	count: number,
	exact: boolean,
	experience: number,
	time: number
}

export const randomName = (length = 16): string => Array.from({ length }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');

export const emptyDraft = (station: Station, name = randomName()): Draft => ({
	station, name, group: '',
	slots: new Array(SLOTS[stationOf(station).layout]).fill(''),
	count: 1, exact: false, experience: 0, time: 10
});

// UI model <-> recipe JSON (the logic lives in core/gen/recipe.ts)
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Throws when the file does not read as its station: the caller falls back to an empty draft. */
export function fromData (name: string, d: Json): Draft {
	const station = readType(d) as Station;
	const draft = emptyDraft(station, name);
	switch (stationOf(station).layout) {
	case 'grid2':
	case 'grid3': {
		const t = readTable(d);
		return { ...draft, slots: t.cases, count: t.count, exact: t.exact, group: t.group ?? '' };
	}
	case 'stonecutter': {
		const s = readStonecutter(d);
		return { ...draft, slots: [s.recipe, s.result], count: s.count, group: s.group ?? '' };
	}
	case 'smithing': {
		const s = readSmithing(d);
		return { ...draft, slots: [s.template, s.base, s.addition, s.result] };
	}
	default: {
		const f = readFurnace(d);
		return { ...draft, slots: [f.recipe, f.result], experience: f.experience, time: f.time, group: f.group ?? '' };
	}
	}
}

/** Throws the error codes of core/gen/recipe (empty_result, incorrect_count...). */
export function toData (r: Draft): Json {
	const group = r.group || undefined;
	const [a, b, c, d] = r.slots;
	switch (stationOf(r.station).layout) {
	case 'grid2':
	case 'grid3':
		return writeTable({ cases: r.slots, count: r.count, exact: r.exact, group });
	case 'stonecutter':
		return writeStonecutter({ recipe: a, result: b, count: r.count, group });
	case 'smithing':
		return writeSmithing({ template: a, base: b, addition: c, result: d });
	default:
		return writeFurnace(r.station, { recipe: a, result: b, experience: r.experience, time: r.time, group });
	}
}
