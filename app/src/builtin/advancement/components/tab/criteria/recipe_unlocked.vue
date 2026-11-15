<template>
	<q-select use-input use-chips multiple new-value-mode="add-unique"
		v-model="data.recipes"
		:label="$capitalize($t('builtin.advancement.type.recipe'))"
	/>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';

interface recipe_unlocked { recipes: string | string[] | null }

export default defineComponent({
	name: 'TabRecipeUnlocked',
	components: {

	},
	props: {
		modelValue: {
			type: Object as PropType<recipe_unlocked>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<recipe_unlocked>({
			recipes: props.modelValue.recipes == null ? [] : [props.modelValue.recipes].flat()
		} as recipe_unlocked);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
