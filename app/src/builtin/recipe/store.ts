import { ref, toRaw } from 'vue';
import { saveMapData } from '@/app/mapData';
import type { MapData } from '@/app/core/mapFile';
import { checkName, readType } from '@/app/core/gen/recipe';
import { currentMapDir } from '@/app/useMapEditor';
import { emptyDraft, fromData, toData, type Draft, type Station } from './interface';

interface Group { group: string, el: { name: string, station: string }[] }

export const draft = ref<Draft | null>(null);
// Name on disk of the open recipe; null while it is not saved yet.
export const selectedRecipeName = ref<string | null>(null);
export const recipeList = ref<Group[]>([]);

let map: MapData;

const refresh = () => {
	const groups = new Map<string, Group['el']>([['default', []]]);
	for (const r of map.recipes) {
		const g = typeof r.data.group === 'string' && r.data.group ? r.data.group : 'default';
		groups.set(g, [...(groups.get(g) ?? []), { name: r.name, station: readType(r.data) }]);
	}
	recipeList.value = [...groups].map(([group, el]) => ({ group, el }));
};

export function setRecipes(m: MapData) {
	map = m;
	refresh();
}

const save = async () => {
	await saveMapData(currentMapDir(), map);
	refresh();
};

export function openRecipe(name: string): boolean {
	const data = map?.recipes.find((r) => r.name === name)?.data;
	if (!data) return false;
	const raw = structuredClone(toRaw(data));
	try {
		draft.value = fromData(name, raw);
	} catch {
		draft.value = emptyDraft(readType(raw) as Station, name);
	}
	selectedRecipeName.value = name;
	return true;
}

export function newRecipe(station: Station, name?: string) {
	draft.value = emptyDraft(station, name || undefined);
	selectedRecipeName.value = null;
}

export function closeRecipe() {
	draft.value = null;
	selectedRecipeName.value = null;
}

// Throws the error codes of core/gen/recipe.
export async function saveDraft() {
	if (!draft.value) return;
	const name = draft.value.name.trim();
	const data = toData(draft.value);
	if (!name) throw new Error('empty_name');
	checkName(name);
	const old = map.recipes.find((r) => r.name === name);
	if (old) old.data = data;
	else map.recipes.push({ name, data });
	await save();
	selectedRecipeName.value = name;
}

export async function deleteRecipe(name: string) {
	map.recipes = map.recipes.filter((r) => r.name !== name);
	await save();
}
