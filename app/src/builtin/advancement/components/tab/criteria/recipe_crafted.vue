<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
		</McSection>
	</div>
	<McTags
		v-model="data.recipes"
		:label="$capitalize($t('builtin.advancement.tab.recipe_crafted.recipeId'))"
		class="m-1"
	/>
	<div class="mt-2">
		<McButton aria-label="Add" variant="primary" icon="add" class="full-width" @click="addIngredient" />
		<McSection v-for="(_item, index) in data.ingredients" :key="index" :title="String(index + 1)">
			<McButton aria-label="Remove" variant="danger" icon="remove" @click="removeIngredient(index)" />
			<interface-item v-model="data.ingredients[index]" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection, McButton, McTags } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import interfaceEntity from '../../interface/entityPlayer.vue';
import InterfaceItem from '../../interface/item.vue';
import type { entity, item } from '../../../model';

interface recipe_crafted { player: entity | null; recipes: string | string[]; ingredients: item[] }

export default defineComponent({
	name: 'TabRecipeCrafted',
	components: {
		McSection, McButton, McTags,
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