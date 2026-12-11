<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue';
import { McButton } from '@/app/ui';
import './fields.css';
import type { CondKind } from '../triggers/triggers';
import BlockUseField from './BlockUseField.vue';
import BlocksField from './BlocksField.vue';
import DamageField from './DamageField.vue';
import DamageSourceField from './DamageSourceField.vue';
import DimensionField from './DimensionField.vue';
import DistanceField from './DistanceField.vue';
import EffectsField from './EffectsField.vue';
import EntityField from './EntityField.vue';
import Group from './Group.vue';
import IdListField from './IdListField.vue';
import ItemField from './ItemField.vue';
import JsonField from './JsonField.vue';
import LocationField from './LocationField.vue';
import PotionField from './PotionField.vue';
import RangeField from './RangeField.vue';
import SlotsField from './SlotsField.vue';
import StateField from './StateField.vue';
import { useFields } from './i18n';
import { prune, same } from './shape';

// The widget of one trigger condition, picked by its kind. `list`: a list of that widget (rows added and removed).
const props = defineProps<{ kind: CondKind, list?: boolean, modelValue?: unknown, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: unknown] }>();
const t = useFields();
const widgets: Record<CondKind, [Component, Record<string, unknown>?]> = {
	entity: [EntityField], block_use: [BlockUseField], location: [LocationField], blocks: [BlocksField], state: [StateField],
	int: [RangeField, { integer: true, exact: true }], int_range: [RangeField, { integer: true }], range: [RangeField],
	item: [ItemField], potion: [PotionField], dimension: [DimensionField], effects: [EffectsField], damage: [DamageField],
	damage_type: [DamageSourceField], distance: [DistanceField], slots: [SlotsField],
	recipes: [IdListField, { kind: 'recipes' }], recipe: [IdListField, { kind: 'recipe' }], loot_tables: [IdListField, { kind: 'loot_tables' }]
};
const widget = computed(() => widgets[props.kind] ?? [JsonField]);
// Rows being added stay empty here until they hold a value.
const rows = ref<unknown[]>(Array.isArray(props.modelValue) ? [...props.modelValue] : []);
const clean = (r: unknown[]) => { const out = r.filter((v) => v !== undefined && v !== '' && (typeof v !== 'object' || v === null || prune(v as Record<string, unknown>) !== undefined || Array.isArray(v))); return out.length ? out : undefined; };
watch(() => props.modelValue, (v) => { if (props.list && !same(clean(rows.value), v)) rows.value = Array.isArray(v) ? [...v] : []; });
const setRow = (i: number, v: unknown) => { rows.value[i] = v; emit('update:modelValue', clean(rows.value)); };
const removeRow = (i: number) => { rows.value.splice(i, 1); emit('update:modelValue', clean(rows.value)); };
</script>
<template>
	<Group v-if="list" :label="label">
		<div v-for="(r, i) in rows" :key="i" class="ff-opt">
			<div class="ff-grow"><component :is="widget[0]" v-bind="widget[1]" :model-value="r" @update:model-value="setRow(i, $event)" /></div>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="t('fields.common.remove')" @click="removeRow(i)" />
		</div>
		<div><McButton :size="24" icon="add" :label="t('fields.common.addRow')" @click="rows.push(undefined)" /></div>
	</Group>
	<component :is="widget[0]" v-else v-bind="widget[1]" :model-value="modelValue" :label="label" @update:model-value="emit('update:modelValue', $event)" />
</template>
