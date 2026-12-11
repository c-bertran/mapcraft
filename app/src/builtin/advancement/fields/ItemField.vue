<script setup lang="ts">
import './fields.css';
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import JsonField from './JsonField.vue';
import Optional from './Optional.vue';
import RangeField from './RangeField.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Item } from './types';

// Item predicate { items, count, components, predicates }: items and count first, the rest behind "Add condition".
const props = defineProps<{ modelValue?: Item, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Item | undefined] }>();
const t = useFields();
const set = (k: keyof Item, v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
</script>
<template>
	<Group :label="label">
		<IdsField :model-value="modelValue?.items" kind="item" :label="t('fields.item.items')" @update:model-value="set('items', $event)" />
		<RangeField integer :min="0" :model-value="modelValue?.count" :label="t('fields.item.count')" @update:model-value="set('count', $event)" />
		<Optional :keys="['components', 'predicates']" :value="modelValue" prefix="item" @remove="set($event as keyof Item, undefined)">
			<template #components><JsonField :model-value="modelValue?.components" :label="t('fields.item.components')" @update:model-value="set('components', $event)" /></template>
			<template #predicates><JsonField :model-value="modelValue?.predicates" :label="t('fields.item.predicates')" @update:model-value="set('predicates', $event)" /></template>
		</Optional>
	</Group>
</template>
