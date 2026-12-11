<script setup lang="ts">
import './fields.css';
import Group from './Group.vue';
import ItemField from './ItemField.vue';
import Optional from './Optional.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import { SLOTS, type Equipment } from './types';

// { head, chest, legs, feet, mainhand, offhand, body, saddle }: each slot is an item predicate, added on demand.
const props = defineProps<{ modelValue?: Equipment, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Equipment | undefined] }>();
const t = useFields();
const set = (k: typeof SLOTS[number], v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
</script>
<template>
	<Group :label="label">
		<Optional :keys="SLOTS" :value="modelValue" prefix="equipment" @remove="set($event as typeof SLOTS[number], undefined)">
			<template v-for="k in SLOTS" :key="k" #[k]><ItemField :model-value="modelValue?.[k]" :label="t(`fields.equipment.${k}`)" @update:model-value="set(k, $event)" /></template>
		</Optional>
	</Group>
</template>
