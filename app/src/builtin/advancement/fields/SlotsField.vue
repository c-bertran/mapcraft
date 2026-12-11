<script setup lang="ts">
import Group from './Group.vue';
import RangeField from './RangeField.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Slots } from './types';

// inventory_changed.slots: how many slots are empty, occupied or full stacks.
const props = defineProps<{ modelValue?: Slots, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Slots | undefined] }>();
const t = useFields();
const keys = ['occupied', 'full', 'empty'] as const;
</script>
<template>
	<Group :label="label">
		<RangeField
			v-for="k in keys" :key="k" integer :min="0" :model-value="modelValue?.[k]" :label="t(`fields.slots.${k}`)"
			@update:model-value="emit('update:modelValue', setKey(props.modelValue, k, $event))"
		/>
	</Group>
</template>
