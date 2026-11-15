import type { MapData } from '../mapFile.ts';

const dir = 'data/mapcraft-data/recipe'; // 26.x folder is singular

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	for (const r of map.recipes) files[`${dir}/${r.name}.json`] = JSON.stringify(r.data, null, 2) + '\n';
	return { datapack: files };
}

// Reader/writer between the UI's flat models (item ids as strings, '' = empty slot) and 26.3 recipe JSON.
// Recipe JSON is untrusted (hand-edited or v1), hence the loose type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = Record<string, any>;

// shortcut: an array ingredient is shown by its first entry (saving flattens it), a tag as '#tag'; upgrade when the UI can edit lists.
// Also accepts the 1.21.1 {item}/{tag} objects so v1 maps still load.
const ing = (v: unknown): string => {
	const x = Array.isArray(v) ? v[0] : v;
	if (typeof x === 'string') return x;
	const o = (x ?? {}) as { item?: string, tag?: string };
	return o.item ?? (o.tag ? `#${o.tag}` : '');
};
const res = (v: unknown): { id: string, count: number } => {
	const o = typeof v === 'string' ? { id: v } : (v ?? {}) as { id?: string, item?: string, count?: number };
	return { id: o.id ?? o.item ?? '', count: o.count ?? 1 };
};
const need = (ok: unknown, err: string) => { if (!ok) throw new Error(err); };
const withGroup = (o: J, group?: string): J => (group ? { ...o, group } : o);

export function checkName(name: string): void {
	need(/^[a-z0-9_.-]+$/.test(name), 'incorrect_name');
}

const shaped = (d: J) => d.type === 'minecraft:crafting_shaped';
const gridSize = (d: J): number => {
	const small = shaped(d)
		? d.pattern.length <= 2 && d.pattern.every((r: string) => r.length <= 2)
		: (d.ingredients ?? []).length <= 4;
	return small ? 2 : 3;
};

/** Which UI tab a recipe opens in. Plain `smithing` (removed in 1.20) opens as smithing. */
export function readType(d: J): string {
	if (d.type === 'minecraft:smithing_transform') return 'minecraft:smithing';
	return d.type === 'minecraft:crafting_shaped' || d.type === 'minecraft:crafting_shapeless'
		? (gridSize(d) === 2 ? 'player' : 'crafting')
		: d.type;
}

/** cases: the grid row by row (2x2 or 3x3), then the result as last entry. exact = shaped. */
export interface Table { cases: string[], count: number, exact: boolean, group?: string }

export function readTable(d: J): Table {
	const size = gridSize(d);
	const cases: string[] = new Array(size * size + 1).fill('');
	if (shaped(d)) {
		d.pattern.forEach((row: string, r: number) => [...row].forEach((ch, c) => {
			cases[r * size + c] = ch === ' ' ? '' : ing(d.key[ch]);
		}));
	} else (d.ingredients ?? []).forEach((v: unknown, i: number) => { cases[i] = ing(v); });
	const { id, count } = res(d.result);
	cases[size * size] = id;
	return { cases, count, exact: shaped(d), group: d.group };
}

export function writeTable(t: Table): J {
	const items = t.cases.slice(0, -1);
	const result = t.cases[t.cases.length - 1];
	need(items.some(Boolean), 'empty_recipes');
	need(result, 'empty_result');
	need(Number.isInteger(t.count) && t.count >= 1 && t.count <= 64, 'incorrect_count');
	const out = { result: { id: result, count: t.count } };
	if (!t.exact) return withGroup({ type: 'minecraft:crafting_shapeless', ingredients: items.filter(Boolean), ...out }, t.group);
	const size = Math.sqrt(items.length);
	const key: Record<string, string> = {};
	const letter = (id: string) => {
		if (!id) return ' ';
		let c = Object.keys(key).find((k) => key[k] === id);
		if (!c) key[c = String.fromCharCode(65 + Object.keys(key).length)] = id;
		return c;
	};
	const pattern = Array.from({ length: size }, (_, r) => items.slice(r * size, (r + 1) * size).map(letter).join(''));
	return withGroup({ type: 'minecraft:crafting_shaped', key, pattern, ...out }, t.group);
}

/** time in seconds (the UI unit); the file holds ticks. */
export interface Furnace { recipe: string, result: string, experience: number, time: number, group?: string }

export function readFurnace(d: J): Furnace {
	return { recipe: ing(d.ingredient), result: res(d.result).id, experience: d.experience ?? 0, time: (d.cookingtime ?? 0) / 20, group: d.group };
}

export function writeFurnace(type: string, f: Furnace): J {
	need(f.recipe, 'empty_recipe');
	need(f.result, 'empty_result');
	need(f.experience >= 0, 'empty_experience');
	need(f.time > 0, 'empty_time');
	return withGroup({ type, ingredient: f.recipe, result: { id: f.result }, experience: f.experience, cookingtime: Math.round(f.time * 20) }, f.group);
}

export interface Stonecutter { recipe: string, result: string, count: number, group?: string }

export function readStonecutter(d: J): Stonecutter {
	const { id, count } = res(d.result);
	return { recipe: ing(d.ingredient), result: id, count: d.count ?? count, group: d.group }; // 1.21.1 kept count beside the result
}

export function writeStonecutter(s: Stonecutter): J {
	need(s.recipe, 'empty_recipe');
	need(s.result, 'empty_result');
	need(Number.isInteger(s.count) && s.count >= 1 && s.count <= 64, 'incorrect_count');
	return withGroup({ type: 'minecraft:stonecutting', ingredient: s.recipe, result: { id: s.result, count: s.count } }, s.group);
}

export interface Smithing { template: string, base: string, addition: string, result: string }

export function readSmithing(d: J): Smithing {
	return { template: ing(d.template), base: ing(d.base), addition: ing(d.addition), result: res(d.result).id }; // plain smithing has no template: it stays empty
}

export function writeSmithing(s: Smithing): J {
	need(s.template, 'empty_template');
	need(s.base, 'empty_base');
	need(s.addition, 'empty_addition');
	need(s.result, 'empty_result');
	return { type: 'minecraft:smithing_transform', template: s.template, base: s.base, addition: s.addition, result: { id: s.result } };
}
