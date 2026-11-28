<template>
	<q-splitter
		v-model="splitter"
		:limits="[15,35]"
	>
		<template v-slot:before>
			<list @select="handleListSelection" />
		</template>
		<template v-slot:after>
			<q-tabs
				v-model="selectedRecipeType"
				dense
				infinite
				class="text-grey"
				active-color="primary"
				indicator-color="primary"
				align="justify"
			>
				<q-tab name="player">
					<q-img :src="$toPublic('imgs/minecraft/player.png')" />
				</q-tab>
				<q-tab name="crafting">
					<q-img :src="$toPublic('imgs/minecraft/block/crafting_table.webp')" />
				</q-tab>
				<q-tab name="minecraft:smelting">
					<q-img :src="$toPublic('imgs/minecraft/block/furnace.webp')" />
				</q-tab>
				<q-tab name="minecraft:blasting">
					<q-img :src="$toPublic('imgs/minecraft/block/blast_furnace.webp')" />
				</q-tab>
				<q-tab name="minecraft:campfire_cooking">
					<q-img :src="$toPublic('imgs/minecraft/block/campfire.webp')" />
				</q-tab>
				<q-tab name="minecraft:smoking">
					<q-img :src="$toPublic('imgs/minecraft/block/smoker.webp')" />
				</q-tab>
				<q-tab name="minecraft:stonecutting">
					<q-img :src="$toPublic('imgs/minecraft/block/stonecutter.webp')" />
				</q-tab>
				<q-tab name="minecraft:smithing">
					<q-img :src="$toPublic('imgs/minecraft/block/smithing_table.webp')" />
				</q-tab>
			</q-tabs>
			<q-tab-panels
				v-model="selectedRecipeType"
				class="tab transparent"
				animated
				@transition="reset()"
			>
				<q-tab-panel name="player" class="q-pa-none">
					<craft-player
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="crafting" class="q-pa-none">
					<craft-table
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="minecraft:smelting" class="q-pa-none">
					<furnace
						type="minecraft:smelting"
						:name="$capitalize($t('builtin.recipe.tabs.furnace'))"
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="minecraft:blasting" class="q-pa-none">
					<furnace
						type="minecraft:blasting"
						:name="$capitalize($t('builtin.recipe.tabs.blast'))"
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="minecraft:campfire_cooking" class="q-pa-none">
					<furnace
						type="minecraft:campfire_cooking"
						:name="$capitalize($t('builtin.recipe.tabs.campfire'))"
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="minecraft:smoking" class="q-pa-none">
					<furnace
						type="minecraft:smoking"
						:name="$capitalize($t('builtin.recipe.tabs.smoker'))"
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="minecraft:stonecutting" class="q-pa-none">
					<stonecutter
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
				<q-tab-panel name="minecraft:smithing" class="q-pa-none">
					<smithing
						:selection="selectionReturn"
						@open-dialog="openDialog"
						@error="creationErrorNotif"
						@delete="deletion"
					/>
				</q-tab-panel>
			</q-tab-panels>
		</template>
	</q-splitter>
	<keep-alive>
		<dialog-item-selection
			:modal="openSelectionModal"
			@close="handleClose"
			@selected="handleSelection"
		/>
	</keep-alive>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { onRestore } from '@/app/history';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { mapStore } from '@/store/map';
import { capitalize } from '@/app/plugins/app';
import { useToast } from '@/app/ui';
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

		const splitter = ref<number>(30);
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
		};

		const reset = () => {
			selectedRecipeName.value = null;
			selectedRecipeData.value = null;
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
		onBeforeMount(() => {
			const load = () => initRecipes(storeMap.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '')).catch((e) => console.error('recipe', e));
			ready = load();
			offRestore = onRestore(() => { selectedRecipeName.value = null; selectedRecipeData.value = null; ready = load(); });
			void selectFromQuery();
		});
		onBeforeUnmount(() => offRestore());

		return {
			selectedRecipeType,
			selectedRecipeData,

			splitter,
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
.q-tab img {
	width: 3em;
}
.q-panel > div {
	height: unset;
}
.main {
	height: inherit;
}
.left {
	width: 30%;
	border-right: 1px solid #c1c1c1;
}
.right {
	width: 70%
}
.tab {
	height: calc(100% - 65px);
}
.transparent {
	background-color: transparent;
}
</style>
