<script setup lang="ts">
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import StateField from './StateField.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Fluid } from './types';

// Fluid predicate { fluids, state }.
const props = defineProps<{ modelValue?: Fluid, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Fluid | undefined] }>();
const t = useFields();
const set = (k: keyof Fluid, v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
</script>
<template>
	<Group :label="label">
		<IdsField :model-value="modelValue?.fluids" :label="t('fields.fluid.fluids')" @update:model-value="set('fluids', $event)" />
		<StateField :model-value="modelValue?.state" :label="t('fields.fluid.state')" @update:model-value="set('state', $event)" />
	</Group>
</template>
