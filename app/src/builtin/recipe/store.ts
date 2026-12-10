import { ref, toRaw } from 'vue';
import { loadMapData, saveMapData } from '@/app/mapData';
import type { MapData } from '@/app/core/mapFile';
import { checkName, readType } from '@/app/core/gen/recipe';
import { emptyDraft, fromData, toData, type Draft, type Station } from './interface';

export interface listInterface {
	group: string,
	el: { name: string, station: string }[]
}

/** The recipe open in the editor, null when none. `selectedRecipeName` is its name on disk (null: not saved yet). */
export const draft = ref<Draft | null>(null);
export const selectedRecipeName = ref<string | null>(null);
export const recipeList = ref<listInterface[]>([]);

let mapDir = '';
let map: MapData;

const refresh = () => {
	const groups = new Map<string, listInterface['el']>([['default', []]]);
	for (const r of map.recipes) {
		const g = typeof r.data.group === 'string' && r.data.group ? r.data.group : 'default';
		groups.set(g, [...(groups.get(g) ?? []), { name: r.name, station: readType(r.data) }]);
	}
	recipeList.value = [...groups].map(([group, el]) => ({ group, el }));
};

export async function initRecipes(dir: string): Promise<void> {
	mapDir = dir;
	map = await loadMapData(dir);
	refresh();
}

export const recipeData = (name: string) => map?.recipes.find((r) => r.name === name)?.data;

/** Opens a saved recipe; a file that does not read opens empty on its station. */
export function openRecipe(name: string): boolean {
	const data = recipeData(name);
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

export function newRecipe(station: Station, name?: string): void {
	draft.value = emptyDraft(station, name || undefined);
	selectedRecipeName.value = null;
}

export function closeRecipe(): void {
	draft.value = null;
	selectedRecipeName.value = null;
}

export async function putRecipe(name: string | undefined, data: Record<string, unknown>): Promise<void> {
	if (!name) throw new Error('empty_name');
	checkName(name);
	const old = map.recipes.find((r) => r.name === name);
	if (old) old.data = data;
	else map.recipes.push({ name, data });
	await saveMapData(mapDir, map);
	refresh();
}

/** Writes the draft under its name. Throws the error codes of core/gen/recipe. */
export async function saveDraft(): Promise<void> {
	if (!draft.value) return;
	const name = draft.value.name.trim();
	await putRecipe(name, toData(draft.value));
	selectedRecipeName.value = name;
}

export async function deleteRecipe(name: string): Promise<void> {
	map.recipes = map.recipes.filter((r) => r.name !== name);
	await saveMapData(mapDir, map);
	refresh();
}
