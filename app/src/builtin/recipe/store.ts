import { ref } from 'vue';
import { loadMapData, saveMapData } from '@/app/mapData';
import type { MapData } from '@/app/core/mapFile';
import { checkName } from '@/app/core/gen/recipe';
import type { listInterface, typeFurnace, typeSmithing, typeStoneCutter } from './interface';

export const selectedRecipeType = ref<typeFurnace | typeStoneCutter | typeSmithing | 'crafting' | 'player'>('player');
export const selectedRecipeData = ref<Record<string, any> | null>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
export const selectedRecipeName = ref<string | null>(null);

export const recipeList = ref<listInterface[]>([]);

let mapDir = '';
let map: MapData;

const refresh = () => {
	const groups = new Map<string, { name: string }[]>([['default', []]]);
	for (const r of map.recipes) {
		const g = typeof r.data.group === 'string' && r.data.group ? r.data.group : 'default';
		groups.set(g, [...(groups.get(g) ?? []), { name: r.name }]);
	}
	recipeList.value = [...groups].map(([group, el]) => ({ group, el }));
};

export async function initRecipes(dir: string): Promise<void> {
	mapDir = dir;
	map = await loadMapData(dir);
	refresh();
}

export const recipeData = (name: string) => map.recipes.find((r) => r.name === name)?.data;

export async function putRecipe(name: string | undefined, data: Record<string, unknown>): Promise<void> {
	if (!name) throw new Error('empty_name');
	checkName(name);
	const old = map.recipes.find((r) => r.name === name);
	if (old) old.data = data;
	else map.recipes.push({ name, data });
	await saveMapData(mapDir, map);
	refresh();
}

export async function deleteRecipe(name: string): Promise<void> {
	map.recipes = map.recipes.filter((r) => r.name !== name);
	await saveMapData(mapDir, map);
	refresh();
}
