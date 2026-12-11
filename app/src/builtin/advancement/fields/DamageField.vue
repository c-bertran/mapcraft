<script setup lang="ts">
import './fields.css';
import DamageSourceField from './DamageSourceField.vue';
import EntityField from './EntityField.vue';
import Group from './Group.vue';
import Optional from './Optional.vue';
import RangeField from './RangeField.vue';
import YesNoField from './YesNoField.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Damage } from './types';

// Damage predicate: dealt and taken first, the rest behind "Add condition".
const props = defineProps<{ modelValue?: Damage, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Damage | undefined] }>();
const t = useFields();
const set = (k: keyof Damage, v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
</script>
<template>
	<Group :label="label">
		<RangeField :model-value="modelValue?.dealt" :label="t('fields.damage.dealt')" @update:model-value="set('dealt', $event)" />
		<RangeField :model-value="modelValue?.taken" :label="t('fields.damage.taken')" @update:model-value="set('taken', $event)" />
		<Optional
			:keys="['blocked', 'source_entity', 'type']" :value="modelValue" prefix="damage"
			@add="$event === 'blocked' && set('blocked', true)" @remove="set($event as keyof Damage, undefined)"
		>
			<template #blocked><YesNoField :model-value="modelValue?.blocked" :label="t('fields.damage.blocked')" @update:model-value="set('blocked', $event)" /></template>
			<template #source_entity><EntityField :model-value="modelValue?.source_entity" :label="t('fields.damage.source_entity')" @update:model-value="set('source_entity', $event)" /></template>
			<template #type><DamageSourceField :model-value="modelValue?.type" :label="t('fields.damage.type')" @update:model-value="set('type', $event)" /></template>
		</Optional>
	</Group>
</template>
