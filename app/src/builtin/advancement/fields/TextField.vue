<script setup lang="ts">
import { McInput } from '@/app/ui';

defineProps<{ modelValue?: unknown, label?: string, mono?: boolean, trim?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: string | undefined] }>();
</script>
<template>
	<div class="ff">
		<label>{{ label }}</label>
		<McInput
			:mono="mono" :model-value="typeof modelValue === 'string' ? modelValue : ''" :aria-label="label"
			@update:model-value="emit('update:modelValue', trim ? String($event).trim() || undefined : String($event))"
		/>
	</div>
</template>
