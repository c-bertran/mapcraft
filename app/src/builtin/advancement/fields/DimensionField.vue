<script setup lang="ts">
import IdsField from './IdsField.vue';
import { useFields } from './i18n';

const props = defineProps<{ modelValue?: string, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string | undefined] }>();
const t = useFields();
const options = ['minecraft:overworld', 'minecraft:the_nether', 'minecraft:the_end'];
</script>
<template>
	<IdsField
		single :options="options" :model-value="props.modelValue" :label="label ?? t('fields.dimension.dimension')"
		@update:model-value="emit('update:modelValue', $event as string | undefined)"
	/>
</template>
