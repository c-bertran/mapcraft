<script setup lang="ts">
import RangeField from './RangeField.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Light } from './types';

// Light predicate { light: 0..15 or a range }.
const props = defineProps<{ modelValue?: Light, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Light | undefined] }>();
const t = useFields();
</script>
<template>
	<RangeField
		integer :min="0" :max="15" :model-value="modelValue?.light" :label="label ?? t('fields.light.light')"
		@update:model-value="emit('update:modelValue', setKey(props.modelValue, 'light', $event))"
	/>
</template>
