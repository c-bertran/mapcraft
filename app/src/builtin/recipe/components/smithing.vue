<template>
	<div class="q-ma-md">
		<span class="text-h6 q-pb-sm">
			{{ $capitalize($t('builtin.recipe.tabs.smithing')) }}
		</span>
		<q-separator />
	</div>
	<div class="craft">
		<div class="craft_background">
			<case-vue
				:data="recipe.template"
				@remove="removeSelect('template')"
				@select="openSelect('template')"
			/>
			<case-vue
				:data="recipe.base"
				@remove="removeSelect('base')"
				@select="openSelect('base')"
			/>
			<img
				class="craft_fire_and_cross"
				:src="$toPublic('imgs/minecraft/cross.png')"
			/>
			<case-vue
				:data="recipe.addition"
				@remove="removeSelect('addition')"
				@select="openSelect('addition')"
			/>
			<img
				class="craft_arrow"
				:src="$toPublic('imgs/minecraft/arrow.png')"
			/>
			<case-vue
				:data="recipe.result"
				@remove="removeSelect('result')"
				@select="openSelect('result')"
			/>
		</div>
	</div>
	<option-base :config="recipe" />
	<optionButtonVue
		@create="createRecipe"
		@delete="deleteRecipe"
	/>
</template>

<script lang="ts">
import * as bridge from '@/bridge'; // log only
import { defineComponent, onMounted, ref, toRaw, watch, type PropType } from 'vue';
import caseVue from './case.vue';
import optionButtonVue from './optionButton.vue';
import optionBase from './optionBase.vue';
import { putRecipe, selectedRecipeData, selectedRecipeName } from '../store';
import { toCase, type caseData, type smithingTable } from '../interface';
import { readSmithing, writeSmithing } from '@/app/core/gen/recipe';

export default defineComponent({
	name: 'Smithing',
	components: { caseVue, optionButtonVue, optionBase },
	props: {
		selection: {
			type: Object as PropType<{ type: 'block' | 'item', id: string, path: string, case: number }>,
			default: undefined,
			required: false
		}
	},
	emits: ['openDialog', 'create', 'error', 'delete'],
	setup (props, { emit }) {
		const recipe = ref<smithingTable>({
			template: {} as caseData,
			base: {} as caseData,
			addition: {} as caseData,
			result: {} as caseData
		});

		const removeSelect = (id: string) => {
			(recipe.value as Record<string, any>)[id] = { type: 'block', id: '', path: '' };
		};

		const openSelect = (id: string) => emit('openDialog', { type: 'recipe', id });

		const readData = () => {
			if (
				!selectedRecipeData.value
				|| (selectedRecipeData.value as any).type !== 'minecraft:smithing_transform' && (selectedRecipeData.value as any).type !== 'minecraft:smithing'
			)
				return;
			try {
				const s = readSmithing(toRaw(selectedRecipeData.value));
				recipe.value = { template: toCase(s.template), base: toCase(s.base), addition: toCase(s.addition), result: toCase(s.result), outputName: selectedRecipeName.value as string };
			} catch {
				recipe.value = {
					template: {} as caseData,
					base: {} as caseData,
					addition: {} as caseData,
					result: {} as caseData,
				};
			}
		};

		const createRecipe = () => putRecipe(recipe.value.outputName, writeSmithing({
			template: recipe.value.template.id,
			base: recipe.value.base.id,
			addition: recipe.value.addition.id,
			result: recipe.value.result.id
		}))
			.then(() => emit('create', recipe.value.outputName))
			.catch((e) => {
				console.error(e);
				bridge.log.error('table', e);
				emit('error', recipe.value.outputName);
			});

		const deleteRecipe = () => emit('delete', recipe.value.outputName);

		onMounted(() => {
			readData();
			watch(() => selectedRecipeName.value, () => readData());
			watch(() => props.selection, (after) => {
				if (after)
					(recipe.value as Record<string, any>)[after.case] = after;
			});
		});

		return {
			recipe,
			removeSelect,
			openSelect,
			createRecipe,
			deleteRecipe
		};
	}
});
</script>

<style scoped>
.craft {
	display: flex;
	justify-content: center;
}
.craft_background {
	display: flex;
	justify-content: space-evenly;
	align-items: center;
	background-color: #c6c7c6;
	height: 250px;
	margin: 0 5em;
	max-width: 480px;
	min-width: 480px;
	border: 5px inset;
}
.case-disabled {
	background-color: #4e4e4e;
	width: 4em;
	height: 4em;
	margin: 0.15em;
	text-align: center;
}
.case {
	background-color: #8c8a8c;
	width: 4em;
	height: 4em;
	margin: 0.15em;
	text-align: center;
	cursor: pointer;
}
.case img {
	position: relative;
	max-width: 4em;
	max-height: 4em;
	transform: translateY(-50%);
	top: 50%;
}
.case:hover {
	background-color: rgba(24, 26, 27, 0.5);
}
.craft_arrow {
	width: 5em;
	height: 5em;
	image-rendering: -webkit-crisp-edges;
	image-rendering: -moz-crisp-edges;
	image-rendering: crisp-edges;
	image-rendering: pixelated;
	-ms-interpolation-mode: nearest-neighbor;
}
.craft_fire_and_cross {
	width: 4em;
	height: 4em;
	image-rendering: -webkit-crisp-edges;
	image-rendering: -moz-crisp-edges;
	image-rendering: crisp-edges;
	image-rendering: pixelated;
	-ms-interpolation-mode: nearest-neighbor;
}
</style>
