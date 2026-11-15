<template>
	<recipe-crafted :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)" />
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import RecipeCrafted from './recipe_crafted.vue';
import type { entity, item } from '../../../model';

interface conditions { player: entity | null; recipes: string | string[]; ingredients: item[] }

export default defineComponent({
	name: 'TabCrafterRecipeCrafted',
	components: { RecipeCrafted },
	props: {
		modelValue: { type: Object as PropType<conditions>, required: true }
	},
	emits: ['update:modelValue']
});
</script>
