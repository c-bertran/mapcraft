<script setup lang="ts">
import { computed, type Component } from 'vue';
import { McSwitch } from '@/app/ui';
import './fields.css';
import IdsField from './IdsField.vue';
import JsonField from './JsonField.vue';
import Predicate from './Predicate.vue';
import RangeField from './RangeField.vue';
import Rows from './Rows.vue';
import StateField from './StateField.vue';
import TextField from './TextField.vue';
import YesNoField from './YesNoField.vue';

const props = defineProps<{ w: string, p?: Record<string, unknown>, modelValue?: unknown, label?: string }>();
defineEmits<{ 'update:modelValue': [value: unknown] }>();
const LEAF: Record<string, Component> = {
	ids: IdsField, range: RangeField, json: JsonField, yesno: YesNoField, state: StateField, text: TextField, switch: McSwitch, rows: Rows
};
const attrs = computed(() => Object.fromEntries(Object.entries(props.p ?? {}).map(([k, v]) => [k, typeof v === 'function' ? v() : v])));
</script>
<template>
	<component :is="LEAF[w]" v-if="LEAF[w]" v-bind="attrs" :model-value="modelValue" :label="label" @update:model-value="$emit('update:modelValue', $event)" />
	<Predicate v-else :spec="w" :model-value="modelValue" :label="label" @update:model-value="$emit('update:modelValue', $event)" />
</template>
