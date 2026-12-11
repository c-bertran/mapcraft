<script setup lang="ts">
import IdsField from './IdsField.vue';
import { useFields } from './i18n';
import type { Ids } from './types';

// Trigger field of kind `blocks`: an id, a #tag or a list of ids.
const props = defineProps<{ modelValue?: Ids, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Ids | undefined] }>();
const t = useFields();
</script>
<template>
	<IdsField :model-value="props.modelValue" kind="block" :label="label ?? t('fields.block.blocks')" @update:model-value="emit('update:modelValue', $event)" />
</template>
