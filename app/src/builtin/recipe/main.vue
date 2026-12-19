<template>
	<McSplitter direction="horizontal" class="rc-root">
		<McSplitterPanel :default-size="22" :min-size="14">
			<RecipeList @select="openRecipe" @create="createOpen = true" />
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
	<PickDialog v-model:open="pickOpen" :current="draft?.slots[pickIndex] ?? ''" :single="pickIndex === (draft?.slots.length ?? 0) - 1" @selected="picked" />
</template>

<script setup lang="ts">
import { computed, onBeforeMount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { undo } from '@/app/history';
import { useMapEditor } from '@/app/useMapEditor';
import { capitalize } from '@/app/plugins/app';
import { McButton, McEmpty, McSplitter, McSplitterPanel, McSplitterHandle } from '@/app/ui';
import { closeRecipe, deleteRecipe, draft, newRecipe, openRecipe, saveDraft, selectedRecipeName, setRecipes } from './store';
import type { Ing } from '@/app/core/gen/recipe';
import { stationOf } from './interface';
import RecipeList from './components/RecipeList.vue';
import RecipeCanvas from './components/RecipeCanvas.vue';
import RecipeInspector from './components/RecipeInspector.vue';
import CreateDialog from './components/CreateDialog.vue';
import PickDialog from './components/PickDialog.vue';
import './components/recipe.css';

defineOptions({ name: 'BuiltinRecipeMain' });

const route = useRoute();
closeRecipe();
// An undo or redo rewrote the file: reload and reopen the recipe that was open.
const { te } = useI18n();
const { t, toast, ready } = useMapEditor('recipe', (m) => {
	const name = selectedRecipeName.value;
	closeRecipe();
	setRecipes(m);
	if (name) openRecipe(name);
});

const createOpen = ref(false);
const pickOpen = ref(false);
const saving = ref(false);
const pickIndex = ref(0);
const layout = computed(() => stationOf(draft.value?.station ?? 'crafting').layout);

const pick = (index: number) => {
	pickIndex.value = index;
	pickOpen.value = true;
};
const picked = (id: Ing) => {
	if (draft.value) draft.value.slots[pickIndex.value] = id;
};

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

// A recipe that was never saved is only closed.
const remove = async () => {
	const name = selectedRecipeName.value;
	if (!name) {
		closeRecipe();
		return;
	}
	try {
		await deleteRecipe(name);
	} catch (e) {
		console.error('delete', e);
		toast.error(capitalize(t('builtin.recipe.notify.deleteError', { name })));
		return;
	}
	closeRecipe();
	toast.info(capitalize(t('builtin.recipe.notify.deleted', { name })), {
		action: { label: t('app.undo'), run: () => { void undo().catch((e) => toast.error(String(e))); } }
	});
};

// ?name=<recipe> (palette) selects that recipe once loaded; ?create=1 opens the new recipe dialog.
const selectFromQuery = async () => {
	await ready();
	if (typeof route.query.name === 'string') openRecipe(route.query.name);
};
watch(() => route.query.name, selectFromQuery);
watch(() => route.query.create, (create) => { if (create === '1') createOpen.value = true; }, { immediate: true });
onBeforeMount(() => void selectFromQuery());
</script>

<style scoped>
.rc-root { height: 100%; }
.rc-editor { height: 100%; display: flex; min-width: 0; }
.rc-canvas-wrap { flex: 1; min-width: 0; }
.rc-side { width: 300px; flex: none; border-left: 1px solid var(--border); }
</style>
