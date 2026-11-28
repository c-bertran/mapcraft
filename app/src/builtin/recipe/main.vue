<template>
	<McSplitter direction="horizontal" class="recipe-layout">
		<McSplitterPanel :default-size="28" :min-size="15">
			<div class="recipe-list">
				<McButton variant="primary" icon="add" :label="$t('builtin.recipe.newRecipe')" @click="createOpen = true" />
				<list @select="handleListSelection" />
			</div>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="72" :min-size="50" class="editor">
			<McEmpty v-if="!editing" icon="restaurant" :title="$t('builtin.recipe.chooseRecipe')" />
			<template v-else>
				<craft-player v-if="selectedRecipeType === 'player'" :key="editorKey" :selection="selectionReturn" @open-dialog="openDialog" @error="creationErrorNotif" @delete="deletion" />
				<craft-table v-else-if="selectedRecipeType === 'crafting'" :key="editorKey" :selection="selectionReturn" @open-dialog="openDialog" @error="creationErrorNotif" @delete="deletion" />
				<stonecutter v-else-if="selectedRecipeType === 'minecraft:stonecutting'" :key="editorKey" :selection="selectionReturn" @open-dialog="openDialog" @error="creationErrorNotif" @delete="deletion" />
				<smithing v-else-if="selectedRecipeType === 'minecraft:smithing'" :key="editorKey" :selection="selectionReturn" @open-dialog="openDialog" @error="creationErrorNotif" @delete="deletion" />
				<furnace v-else :key="editorKey" :type="selectedRecipeType" :name="$t('builtin.recipe.tabs.' + (stations.find(s => s.type === selectedRecipeType)?.label || 'furnace'))" :selection="selectionReturn" @open-dialog="openDialog" @error="creationErrorNotif" @delete="deletion" />
			</template>
		</McSplitterPanel>
	</McSplitter>
	<McDialog v-model:open="createOpen" :title="$t('builtin.recipe.chooseStation')">
		<div class="station-grid">
			<button v-for="station in stations" :key="station.type" type="button" class="station" @click="startRecipe(station.type)">
				<img :src="$toPublic('imgs/minecraft/' + station.image)" alt="" />
				<span>{{ $t('builtin.recipe.tabs.' + station.label) }}</span>
			</button>
		</div>
	</McDialog>
	<dialog-item-selection :modal="openSelectionModal" @close="handleClose" @selected="handleSelection" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { onRestore } from '@/app/history';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { mapStore } from '@/store/map';
import { capitalize } from '@/app/plugins/app';
import { useToast, McButton, McDialog, McEmpty, McSplitter, McSplitterPanel, McSplitterHandle } from '@/app/ui';
import {
	selectedRecipeType,
	selectedRecipeData,
	selectedRecipeName,
	recipeData,
	initRecipes,
	deleteRecipe
} from './store';
import { readType } from '@/app/core/gen/recipe';
import list from './components/list.vue';
import dialogItemSelection from './components/dialog.vue';
import craftPlayer from './components/craftPlayer.vue';
import craftTable from './components/craftTable.vue';
import furnace from './components/furnace.vue';
import smithing from './components/smithing.vue';
import stonecutter from './components/stonecutter.vue';

export default defineComponent({
	name: 'BuiltinRecipeMain',
	components: {
		McButton, McDialog, McEmpty, McSplitter, McSplitterPanel, McSplitterHandle,
		list,
		dialogItemSelection,
		craftPlayer,
		craftTable,
		furnace,
		smithing,
		stonecutter
	},
	setup () {
		const toast = useToast();
		const { t } = useI18n();
		const storeMap = mapStore();
		const route = useRoute();

		const createOpen = ref(false);
		const editing = ref(false);
		const editorKey = ref(0);
		const stations = [
			{ type: 'player', label: 'grid2', image: 'player.png' },
			{ type: 'crafting', label: 'grid3', image: 'block/crafting_table.webp' },
			{ type: 'minecraft:smelting', label: 'furnace', image: 'block/furnace.webp' },
			{ type: 'minecraft:blasting', label: 'blast', image: 'block/blast_furnace.webp' },
			{ type: 'minecraft:campfire_cooking', label: 'campfire', image: 'block/campfire.webp' },
			{ type: 'minecraft:smoking', label: 'smoker', image: 'block/smoker.webp' },
			{ type: 'minecraft:stonecutting', label: 'stonecutter', image: 'block/stonecutter.webp' },
			{ type: 'minecraft:smithing', label: 'smithing', image: 'block/smithing_table.webp' }
		] as const;
		const startRecipe = (type: typeof selectedRecipeType.value) => {
			selectedRecipeName.value = null;
			selectedRecipeData.value = null;
			selectedRecipeType.value = type;
			selectionReturn.value = undefined;
			editorKey.value++;
			editing.value = true;
			createOpen.value = false;
		};
		const openSelectionModal = ref<boolean>(false);
		const saveModalData = ref<{ type: 'recipe' | 'result', id: number}>();
		const selectionReturn = ref<{
			type: 'block' | 'item',
			id: string,
			path: string, case: number
		}>();
		const handleClose = () => {
			openSelectionModal.value = false;
		};
		const handleSelection = (data: { type: 'block' | 'item', path: string, selected: string }) => {
			openSelectionModal.value = false;
			if (!saveModalData.value)
				return;
			selectionReturn.value = {
				type: data.type,
				id: data.selected,
				path: data.path,
				case: saveModalData.value.id
			};
		};
		const openDialog = (data: { type: 'recipe' | 'result', id: number}) => {
			saveModalData.value = data;
			openSelectionModal.value = true;
		};

		const handleListSelection = (recipe: any) => {
			const data = recipeData(recipe.name);
			if (!data)
				return;
			selectedRecipeType.value = readType(data) as typeof selectedRecipeType.value;
			selectedRecipeName.value = recipe.name;
			selectedRecipeData.value = data;
			selectionReturn.value = undefined;
			editorKey.value++;
			editing.value = true;
		};

		const reset = () => {
			selectedRecipeName.value = null;
			selectedRecipeData.value = null;
			editing.value = false;
		};

		const creationErrorNotif = (name: string) => {
			toast.error(capitalize(t('builtin.recipe.notify.createError', { name })));
		};

		const deletion = (name: string) => {
			deleteRecipe(name)
				.then(() => reset())
				.catch((e) => {
					console.error('delete', e);
					toast.error(capitalize(t('builtin.recipe.notify.deleteError', { name })));
				});
		};

		// <save>/<map>/datapacks/mapcraft-data/data/mapcraft-data -> <save>/<map>
		let ready: Promise<void> = Promise.resolve();
		let offRestore = () => {};
		// ?name=<recipe> (palette): select that recipe once the list is loaded
		const selectFromQuery = async () => {
			await ready;
			if (typeof route.query.name === 'string') handleListSelection({ name: route.query.name });
		};
		watch(() => route.query.name, selectFromQuery);
		watch(() => route.query.create, (create) => { if (create === '1') createOpen.value = true; }, { immediate: true });
		onBeforeMount(() => {
			const load = () => initRecipes(storeMap.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '')).catch((e) => console.error('recipe', e));
			ready = load();
			offRestore = onRestore(() => { reset(); ready = load(); });
			void selectFromQuery();
		});
		onBeforeUnmount(() => offRestore());

		return {
			selectedRecipeType,
			selectedRecipeData,

			stations, createOpen, editing, editorKey, startRecipe,
			openSelectionModal,
			saveModalData,
			selectionReturn,
			handleClose,
			handleSelection,
			openDialog,

			handleListSelection,
			reset,

			creationErrorNotif,
			deletion
		};
	}
});
</script>

<style scoped>
.recipe-layout { height: 100%; }
.recipe-list { padding: 12px; overflow: auto; height: 100%; }
.editor { overflow: auto; }
.station-grid { display: grid; grid-template-columns: repeat(2, minmax(120px, 1fr)); gap: 8px; }
.station { display: flex; align-items: center; gap: 10px; padding: 12px; color: var(--text); background: var(--bg-panel); border: 1px solid var(--border); border-radius: 4px; cursor: pointer; }
.station:hover, .station:focus-visible { border-color: var(--accent); }
.station img { width: 36px; height: 36px; object-fit: contain; image-rendering: pixelated; }
</style>
