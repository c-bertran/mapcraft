<template>
	<div class="full-width column justify-center width">
		<span class="text-h6 text-center pb-2">
			{{ $capitalize($t('builtin.advancement.tab.recipe_crafted.ingredients')) }}
		</span>
		<McButton
			icon="add" aria-label="add"
			class="max-width"
			@click="addIngredient"
		/>
		<template
			v-for="(_el, i) in ingredients"
			:key="i"
		>
			<div class="column full-width p-1 mt-2 mb-2">
				<McButton
					icon="delete" aria-label="delete"
					class="full-width"
					@click="removeIngredient(i)"
				/>
				<number-range
					v-model="ingredients[i].count"
					:label="$capitalize($t('builtin.advancement.interface.item.count'))"
				/>
				<number-range
					v-model="ingredients[i].durability"
					:label="$capitalize($t('builtin.advancement.interface.item.durability'))"
				/>
				<McInput
					:model-value="ingredients[i].tag" @update:model-value="ingredients[i].tag = String($event)"
					:label="$capitalize($t('builtin.advancement.interface.common.tag'))"
				/>
				<McInput
					:model-value="ingredients[i].nbt" @update:model-value="ingredients[i].nbt = String($event)"
					:label="$capitalize($t('builtin.advancement.interface.common.nbt'))"
				/>
				<potion
					v-model="ingredients[i].potion"
					:label="$capitalize($t('builtin.advancement.interface.item.potion'))"
				/>

				<span class="text-h6 text-center">
					{{ $capitalize($t('builtin.advancement.interface.item.enchantements')) }}
				</span>
				<div class="row wrap">
					<enchantement v-model="ingredients[i].enchantments" />
				</div>
			</div>
		</template>
	</div>
</template>

<script lang="ts">
import { McInput, McButton } from '@/app/ui';
import { defineComponent, PropType, ref, watch, onBeforeMount } from 'vue';
import numberRange from '../type/numberRange.vue';
import potion from '../select/potion.vue';
import enchantement from '../interface/enchantement.vue';
import { ingredient } from '../../model';

export default defineComponent({
	name: 'TypeIngredients',
	components: { McInput, McButton,
		numberRange,
		potion,
		enchantement
	},
	props: {
		modelValue: {
			type: Object as PropType<ingredient[] | null>,
			required: false,
			default: null
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const ingredients = ref<ingredient[]>([]);

		if (props.modelValue)
			ingredients.value = [ ...props.modelValue];
		const addIngredient = () => ingredients.value.push({} as ingredient);
		const removeIngredient = (i: number) => ingredients.value.splice(i, 1);
		
		onBeforeMount(() => {
			watch(ingredients, (after) => {
				if (after)
					emit('update:modelValue', after);
			}, { deep: true });
		});

		return {
			ingredients,
			addIngredient,
			removeIngredient
		};
	}
});
</script>
