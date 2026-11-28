<template>
	<div class="column items-start width">
		<McButton
			icon="add" aria-label="add"
			class="max-width"
			@click="addRecipe"
		/>
		<div
			v-for="(el, i) in recipes"
			:key="i"
			class="row no-wrap full-width justify-between"
		>
			<McInput
				:model-value="el.key" @update:model-value="el.key = String($event)"
				:label="$capitalize($t('builtin.advancement.type.recipe'))"
			/>
			<McSwitch v-model="el.value" />
			<McButton icon="delete" aria-label="delete" @click="removeRecipe(i)"/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McSwitch, McButton } from '@/app/ui';
import { defineComponent, PropType, ref, watch, onBeforeMount } from 'vue';
import { recipe } from '../../model';

interface recipeInterface {
	key: string,
	value: boolean
}

export default defineComponent({
 components: { McInput, McSwitch, McButton },
	name: 'TypeRecipe',
	props: {
		modelValue: {
			type: Object as PropType<recipe | null>,
			required: false,
			default: null
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const recipes = ref<recipeInterface[]>([]);
		if (props.modelValue) {
			for (const key in props.modelValue)
				recipes.value.push({ key, value: props.modelValue[key] });
		}

		const addRecipe = () => recipes.value.push({ key: '', value: false });

		const removeRecipe = (i: number) => recipes.value.splice(i, 1);
		
		onBeforeMount(() => {
			watch(recipes, (after) => {
				if (after) {
					const ret: recipe = {};
					for (const el of recipes.value) {
						if (el.key)
							ret[el.key] = el.value ?? false;
					}
					emit('update:modelValue', ret);
				}
			}, { deep: true });
		});

		return {
			recipes,

			addRecipe,
			removeRecipe
		};
	}
});
</script>

<style scoped>
.width {
	width: 390px;
}
.max-width {
	width: 100%;
}
</style>