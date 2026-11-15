<template>
	<q-list bordered class="q-mt-sm">
		<q-expansion-item
			expand-separator
			icon="person"
			:label="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
			class="q-ma-xs"
		>
			<interface-entity v-model="data.player" />
		</q-expansion-item>
	</q-list>
	<q-select use-input use-chips multiple new-value-mode="add-unique"
		v-model="data.recipes"
		:label="$capitalize($t('builtin.advancement.tab.recipe_crafted.recipeId'))"
		class="q-ma-xs"
	/>
	<q-list bordered class="q-mt-sm">
		<q-btn icon="add" class="full-width" unelevated outline color="green" @click="addIngredient" />
		<q-expansion-item v-for="(_item, index) in data.ingredients" :key="index" :label="String(index + 1)" expand-separator>
			<q-btn icon="remove" color="red" outline @click="removeIngredient(index)" />
			<interface-item v-model="data.ingredients[index]" />
		</q-expansion-item>
	</q-list>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import interfaceEntity from '../../interface/entityPlayer.vue';
import InterfaceItem from '../../interface/item.vue';
import type { entity, item } from '../../../model';

interface recipe_crafted { player: entity | null; recipes: string | string[]; ingredients: item[] }

export default defineComponent({
	name: 'TabRecipeCrafted',
	components: {
		interfaceEntity,
		InterfaceItem
	},
	props: {
		modelValue: {
			type: Object as PropType<recipe_crafted>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<recipe_crafted>({
			player: props.modelValue.player ?? null,
			recipes: props.modelValue.recipes == null ? [] : [props.modelValue.recipes].flat(),
			ingredients: [...props.modelValue.ingredients ?? []]
		} as recipe_crafted);

		const addIngredient = () => data.value.ingredients.push({} as item);
		const removeIngredient = (index: number) => data.value.ingredients.splice(index, 1);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data,
			addIngredient,
			removeIngredient
		};
	}
});
</script>