<script setup lang="ts">
import { computed } from 'vue';
import { McSegmented } from '@/app/ui';
import { useFields } from './i18n';

const props = defineProps<{ modelValue?: boolean, label?: string, two?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean | undefined] }>();
const t = useFields();
const options = computed(() => (props.two ? ['yes', 'no'] : ['any', 'yes', 'no']).map((value) => ({ value, label: t(`fields.tri.${value}`) })));
const shown = computed(() => {
	if (props.modelValue === false) return 'no';
	return props.modelValue === undefined && !props.two ? 'any' : 'yes';
});
</script>
<template>
	<div class="ff" :class="{ bare: !label }">
		<label v-if="label">{{ label }}</label>
		<McSegmented
			:model-value="shown" :options="options" :aria-label="label"
			@update:model-value="emit('update:modelValue', $event === 'any' ? undefined : $event === 'yes')"
		/>
	</div>
</template>
