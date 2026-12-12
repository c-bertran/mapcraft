import type { MapData } from '../mapFile.ts';

const dir = 'data/mapcraft-data/recipe';

export function generate(map: MapData): { datapack: Record<string, string> } {
	const datapack: Record<string, string> = {};
	for (const r of map.recipes) datapack[`${dir}/${r.name}.json`] = JSON.stringify(r.data, null, 2) + '\n';
	return { datapack };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = Record<string, any>;

// shortcut: an array ingredient is shown by its first entry (saving flattens it); upgrade when the UI can edit lists.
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

const need = (ok: unknown, err: string) => {
	if (!ok) throw new Error(err);
};
const needFilled = (o: J, keys: string[]) => keys.forEach((k) => need(o[k], `empty_${k}`));
const needCount = (n: number) => need(Number.isInteger(n) && n >= 1 && n <= 64, 'incorrect_count');
const withGroup = (o: J, group?: string): J => (group ? { ...o, group } : o);

export const checkName = (name: string) => need(/^[a-z0-9_.-]+$/.test(name), 'incorrect_name');

const shaped = (d: J) => d.type === 'minecraft:crafting_shaped';
const gridSize = (d: J): number => {
	const small = shaped(d)
		? d.pattern.length <= 2 && d.pattern.every((r: string) => r.length <= 2)
		: (d.ingredients ?? []).length <= 4;
	return small ? 2 : 3;
};

export function readType(d: J): string {
	if (d.type === 'minecraft:smithing_transform') return 'minecraft:smithing';
	if (shaped(d) || d.type === 'minecraft:crafting_shapeless') return gridSize(d) === 2 ? 'player' : 'crafting';
	return d.type;
}

export interface Table { cases: string[], count: number, exact: boolean, group?: string }

export function readTable(d: J): Table {
	const size = gridSize(d);
	const cases: string[] = new Array(size * size + 1).fill('');
	if (shaped(d)) {
		d.pattern.forEach((row: string, r: number) => [...row].forEach((ch, c) => {
			cases[r * size + c] = ch === ' ' ? '' : ing(d.key[ch]);
		}));
	} else {
		(d.ingredients ?? []).forEach((v: unknown, i: number) => {
			cases[i] = ing(v);
		});
	}
	const { id, count } = res(d.result);
	cases[size * size] = id;
	return { cases, count, exact: shaped(d), group: d.group };
}

export function writeTable(t: Table): J {
	const items = t.cases.slice(0, -1);
	const result = t.cases.at(-1);
	need(items.some(Boolean), 'empty_recipes');
	need(result, 'empty_result');
	needCount(t.count);
	const out = { result: { id: result, count: t.count } };
	if (!t.exact) return withGroup({ type: 'minecraft:crafting_shapeless', ingredients: items.filter(Boolean), ...out }, t.group);
	const size = Math.sqrt(items.length);
	const ids = [...new Set(items.filter(Boolean))];
	const key = Object.fromEntries(ids.map((id, i) => [String.fromCharCode(65 + i), id]));
	const letter = (id: string) => (id ? String.fromCharCode(65 + ids.indexOf(id)) : ' ');
	const pattern = Array.from({ length: size }, (_, r) => items.slice(r * size, (r + 1) * size).map(letter).join(''));
	return withGroup({ type: 'minecraft:crafting_shaped', key, pattern, ...out }, t.group);
}

export interface Furnace { recipe: string, result: string, experience: number, time: number, group?: string }

export const readFurnace = (d: J): Furnace => ({
	recipe: ing(d.ingredient),
	result: res(d.result).id,
	experience: d.experience ?? 0,
	time: (d.cookingtime ?? 0) / 20,
	group: d.group,
});

export function writeFurnace(type: string, f: Furnace): J {
	needFilled(f, ['recipe', 'result']);
	need(f.experience >= 0, 'empty_experience');
	need(f.time > 0, 'empty_time');
	return withGroup({ type, ingredient: f.recipe, result: { id: f.result }, experience: f.experience, cookingtime: Math.round(f.time * 20) }, f.group);
}

export interface Stonecutter { recipe: string, result: string, count: number, group?: string }

export function readStonecutter(d: J): Stonecutter {
	const { id, count } = res(d.result);
	return { recipe: ing(d.ingredient), result: id, count: d.count ?? count, group: d.group };
}

export function writeStonecutter(s: Stonecutter): J {
	needFilled(s, ['recipe', 'result']);
	needCount(s.count);
	return withGroup({ type: 'minecraft:stonecutting', ingredient: s.recipe, result: { id: s.result, count: s.count } }, s.group);
}

export interface Smithing { template: string, base: string, addition: string, result: string }

export const readSmithing = (d: J): Smithing => ({
	template: ing(d.template),
	base: ing(d.base),
	addition: ing(d.addition),
	result: res(d.result).id,
});

export function writeSmithing(s: Smithing): J {
	needFilled(s, ['template', 'base', 'addition', 'result']);
	return { type: 'minecraft:smithing_transform', template: s.template, base: s.base, addition: s.addition, result: { id: s.result } };
}
