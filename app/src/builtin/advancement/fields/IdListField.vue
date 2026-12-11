<script setup lang="ts">
import IdsField from './IdsField.vue';
import { useFields } from './i18n';
import type { Ids } from './types';

// recipes / loot_tables (a list) and recipe (one id). No registry lists them: ids are typed.
const props = defineProps<{ modelValue?: Ids, kind: 'recipes' | 'loot_tables' | 'recipe', label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Ids | undefined] }>();
const t = useFields();
</script>
<template>
	<IdsField
		:single="kind === 'recipe'" :model-value="props.modelValue" :label="label ?? t(`fields.ids.${kind}`)"
		@update:model-value="emit('update:modelValue', $event)"
	/>
</template>
