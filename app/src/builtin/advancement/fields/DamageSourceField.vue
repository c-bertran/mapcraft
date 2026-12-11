<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton, McSwitch } from '@/app/ui';
import './fields.css';
import { rowsOf, tagsOf } from './damage';
import EntityField from './EntityField.vue';
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import Optional from './Optional.vue';
import YesNoField from './YesNoField.vue';
import { useFields } from './i18n';
import { same, setKey } from './shape';
import type { DamageSource } from './types';

// Damage source: tags ({ id, expected }) first, the entities and "direct" behind "Add condition".
const props = defineProps<{ modelValue?: DamageSource, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: DamageSource | undefined] }>();
const t = useFields();
const set = (k: keyof DamageSource, v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
const rows = ref(rowsOf(props.modelValue?.tags));
watch(rows, (r) => set('tags', tagsOf(r)), { deep: true });
watch(() => props.modelValue?.tags, (v) => { if (!same(tagsOf(rows.value), v)) rows.value = rowsOf(v); });
</script>
<template>
	<Group :label="label">
		<div v-for="(r, i) in rows" :key="i" class="ff-opt">
			<div class="ff-grow">
				<IdsField :model-value="r.id" :label="t('fields.damageType.tag')" @update:model-value="r.id = $event" />
				<McSwitch v-model="r.expected" :label="t('fields.damageType.expected')" />
			</div>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="t('fields.damageType.remove')" @click="rows.splice(i, 1)" />
		</div>
		<div><McButton :size="24" icon="add" :label="t('fields.damageType.add')" @click="rows.push({ id: undefined, expected: true })" /></div>
		<Optional
			:keys="['source_entity', 'direct_entity', 'is_direct']" :value="modelValue" prefix="damageType"
			@add="$event === 'is_direct' && set('is_direct', true)" @remove="set($event as keyof DamageSource, undefined)"
		>
			<template #source_entity><EntityField :model-value="modelValue?.source_entity" :label="t('fields.damageType.source_entity')" @update:model-value="set('source_entity', $event)" /></template>
			<template #direct_entity><EntityField :model-value="modelValue?.direct_entity" :label="t('fields.damageType.direct_entity')" @update:model-value="set('direct_entity', $event)" /></template>
			<template #is_direct><YesNoField :model-value="modelValue?.is_direct" :label="t('fields.damageType.is_direct')" @update:model-value="set('is_direct', $event)" /></template>
		</Optional>
	</Group>
</template>
