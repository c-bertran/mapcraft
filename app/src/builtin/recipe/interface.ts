import { readTable, writeTable } from '@/app/core/gen/recipe';

/**
 * furnace: smelting
 * blast_furnace: blasting
 * campfire: campfire_cooking
 * smoker: smoking
 */
export type typeFurnace = 'minecraft:smelting' | 'minecraft:blasting' | 'minecraft:campfire_cooking' | 'minecraft:smoking';
export type typeStoneCutter = 'minecraft:stonecutting';
export type typeSmithing = 'minecraft:smithing'; // UI tab name; the file holds smithing_transform

// path is unused (textures come from textureUrl(id)); kept so the selection objects keep their shape
export interface caseData {
	type: 'block' | 'item',
	id: string;
	path: string
}

export const toCase = (id: string): caseData => ({ type: 'item', id, path: '' });

export interface listInterface {
	group: string,
	el: { name: string }[]
}

export interface resultTable {
	cases: caseData[],
	result: { item: caseData, count: number },
	options: {
		exact: boolean,
		group?: string,
		outputName?: string
	}
}

export interface furnaceTable {
	recipe: caseData,
	result: caseData,
	options: {
		experience: number,
		time: number,
		group?: string,
		outputName?: string
	}
}

export interface stonecutterTable {
	recipe: caseData,
	result: caseData,
	count: number,
	group?: string
	outputName?: string
}

export interface smithingTable {
	template: caseData,
	base: caseData,
	addition: caseData,
	result: caseData,
	outputName?: string
}

// UI model <-> recipe JSON (the logic lives in core/gen/recipe.ts)
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const tableFrom = (name: string, d: Json): resultTable => {
	const t = readTable(d);
	return {
		cases: t.cases.map(toCase),
		result: { item: toCase(t.cases[t.cases.length - 1]), count: t.count },
		options: { exact: t.exact, group: t.group, outputName: name }
	};
};

/** n = 4 (player) or 9 (table) grid slots; the result is slot n of `cases`. */
export const tableTo = (r: resultTable, n: number): Json => writeTable({
	cases: Array.from({ length: n + 1 }, (_, i) => r.cases[i]?.id ?? ''),
	count: r.result.count,
	exact: r.options.exact,
	group: r.options.group || undefined
});
