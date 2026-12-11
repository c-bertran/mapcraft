<script setup lang="ts">
import Group from './Group.vue';
import RangeField from './RangeField.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Distance } from './types';

// { x, y, z, horizontal, absolute } ranges (doubles). `keys` narrows it (a location's position is x, y, z).
const props = withDefaults(defineProps<{ modelValue?: Distance, label?: string, keys?: (keyof Distance)[] }>(), {
	keys: () => ['x', 'y', 'z', 'horizontal', 'absolute']
});
const emit = defineEmits<{ 'update:modelValue': [value: Distance | undefined] }>();
const t = useFields();
</script>
<template>
	<Group :label="label">
		<RangeField
			v-for="k in keys" :key="k" :model-value="modelValue?.[k]" :label="t(`fields.distance.${k}`)"
			@update:model-value="emit('update:modelValue', setKey(props.modelValue, k, $event))"
		/>
	</Group>
</template>
