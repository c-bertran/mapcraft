<script setup lang="ts">
import { McSegmented } from '@/app/ui';
import './fields.css';
import { useFields } from './i18n';

// A boolean predicate: any (unset), yes (true) or no (false).
const props = defineProps<{ modelValue?: boolean, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean | undefined] }>();
const t = useFields();
const options = ['any', 'yes', 'no'].map((value) => ({ value, label: t(`fields.tri.${value}`) }));
</script>
<template>
	<div class="ff" :class="{ bare: !label }">
		<label v-if="label">{{ label }}</label>
		<McSegmented
			:model-value="props.modelValue === undefined ? 'any' : props.modelValue ? 'yes' : 'no'" :options="options" :aria-label="label"
			@update:model-value="emit('update:modelValue', $event === 'any' ? undefined : $event === 'yes')"
		/>
	</div>
</template>
