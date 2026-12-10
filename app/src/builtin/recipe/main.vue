<template>
	<McSplitter direction="horizontal" class="rc-root">
		<McSplitterPanel :default-size="22" :min-size="14">
			<RecipeList @select="select" @create="createOpen = true" />
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="78" :min-size="50">
			<div v-if="draft" class="rc-editor">
				<RecipeCanvas :layout="layout" :slots="draft.slots" :count="draft.count" class="rc-canvas-wrap" @pick="pick" @clear="draft.slots[$event] = ''" />
				<RecipeInspector :draft="draft" :saved="selectedRecipeName !== null" :saving="saving" class="rc-side" @save="save" @delete="remove" />
			</div>
			<McEmpty v-else icon="grid_on" :title="$t('builtin.recipe.chooseRecipe')">
				<template #action>
					<McButton variant="primary" icon="add" :label="$t('builtin.recipe.newRecipe')" @click="createOpen = true" />
				</template>
			</McEmpty>
		</McSplitterPanel>
	</McSplitter>
	<CreateDialog v-model:open="createOpen" @create="newRecipe" />
	<PickDialog v-model:open="pickOpen" @selected="picked" />
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { onRestore, undo } from '@/app/history';
import { mapStore } from '@/store/map';
import { capitalize } from '@/app/plugins/app';
import { useToast, McButton, McEmpty, McSplitter, McSplitterPanel, McSplitterHandle } from '@/app/ui';
import { closeRecipe, deleteRecipe, draft, initRecipes, newRecipe, openRecipe, saveDraft, selectedRecipeName } from './store';
import { stationOf } from './interface';
import RecipeList from './components/RecipeList.vue';
import RecipeCanvas from './components/RecipeCanvas.vue';
import RecipeInspector from './components/RecipeInspector.vue';
import CreateDialog from './components/CreateDialog.vue';
import PickDialog from './components/PickDialog.vue';
import './components/recipe.css';

// List | station canvas | inspector. Reading and writing the files stays in interface.ts / core/gen/recipe.ts.
defineOptions({ name: 'BuiltinRecipeMain' });

const toast = useToast();
const { t, te } = useI18n();
const storeMap = mapStore();
const route = useRoute();

const createOpen = ref(false);
const pickOpen = ref(false);
const saving = ref(false);
let pickIndex = 0;
const layout = computed(() => stationOf(draft.value?.station ?? 'crafting').layout);

const select = (name: string) => { openRecipe(name); };
const pick = (index: number) => { pickIndex = index; pickOpen.value = true; };
const picked = (id: string) => { if (draft.value) draft.value.slots[pickIndex] = id; };

const reason = (e: unknown) => {
	const code = e instanceof Error ? e.message : String(e);
	const key = `builtin.recipe.errors.${code}`;
	return te(key) ? t(key) : code;
};

const save = async () => {
	const name = draft.value?.name ?? '';
	saving.value = true;
	try {
		await saveDraft();
		toast.info(capitalize(t('builtin.recipe.notify.created', { name })));
	} catch (e) {
		console.error('recipe', e);
		toast.error(capitalize(t('builtin.recipe.notify.createError', { name, e: reason(e) })));
	} finally {
		saving.value = false;
	}
};

// Deleting a recipe never saved only closes it; a saved one goes with a toast that can undo it.
const remove = () => {
	const name = selectedRecipeName.value;
	if (!name) { closeRecipe(); return; }
	deleteRecipe(name)
		.then(() => {
			closeRecipe();
			toast.info(capitalize(t('builtin.recipe.notify.deleted', { name })), {
				action: { label: t('builtin.recipe.undo'), run: () => { void undo().catch((e) => toast.error(String(e))); } }
			});
		})
		.catch((e) => {
			console.error('delete', e);
			toast.error(capitalize(t('builtin.recipe.notify.deleteError', { name })));
		});
};

// <save>/<map>/datapacks/mapcraft-data/data/mapcraft-data -> <save>/<map>
let ready: Promise<void> = Promise.resolve();
let offRestore = () => {};
// ?name=<recipe> (palette): select that recipe once the list is loaded; ?create=1 opens the new recipe dialog
const selectFromQuery = async () => {
	await ready;
	if (typeof route.query.name === 'string') openRecipe(route.query.name);
};
watch(() => route.query.name, selectFromQuery);
watch(() => route.query.create, (create) => { if (create === '1') createOpen.value = true; }, { immediate: true });
onBeforeMount(() => {
	const load = () => initRecipes(storeMap.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '')).catch((e) => console.error('recipe', e));
	closeRecipe();
	ready = load();
	offRestore = onRestore(() => {
		const name = selectedRecipeName.value;
		closeRecipe();
		ready = load().then(() => { if (name) openRecipe(name); });
	});
	void selectFromQuery();
});
onBeforeUnmount(() => offRestore());
</script>

<style scoped>
.rc-root { height: 100%; }
.rc-editor { height: 100%; display: flex; min-width: 0; }
.rc-canvas-wrap { flex: 1; min-width: 0; }
.rc-side { width: 300px; flex: none; border-left: 1px solid var(--border); }
</style>
