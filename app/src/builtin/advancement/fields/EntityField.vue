<script setup lang="ts">
import { computed } from 'vue';
import { McInput } from '@/app/ui';
import './fields.css';
import { registry } from '../lib/registry';
import DistanceField from './DistanceField.vue';
import EffectsField from './EffectsField.vue';
import EntityField from './EntityField.vue';
import EquipmentField from './EquipmentField.vue';
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import JsonField from './JsonField.vue';
import LocationField from './LocationField.vue';
import Optional from './Optional.vue';
import YesNoField from './YesNoField.vue';
import { ENTITY_KEYS, FLAGS, PRE, extraOf, setEntity, viewOf, withExtra } from './entity';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Distance, Effects, Entity, Equipment, Location } from './types';

// A bare entity predicate (the generator wraps it): type, nbt and flags first, the rest behind "Add condition".
const props = defineProps<{ modelValue?: Entity, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Entity | undefined] }>();
const t = useFields();
const types = registry('entity_type').map((id) => `minecraft:${id}`);
const set = (k: string, v: unknown) => emit('update:modelValue', setEntity(props.modelValue, k, v));
const flags = computed(() => props.modelValue?.[`${PRE}flags`] as Record<string, boolean> | undefined);
const setFlag = (k: string, v: boolean | undefined) => set('flags', setKey(flags.value, k, v));
const text = (k: string) => { const v = props.modelValue?.[PRE + k]; return typeof v === 'string' ? v : ''; };
type View = { location?: Location, stepping_on?: Location, distance?: Distance, effects?: Effects, equipment?: Equipment } & Record<string, Entity | undefined>;
const view = computed(() => viewOf(props.modelValue) as View);
const nested = ['vehicle', 'passenger', 'targeted_entity'];
const raw = ['components', 'predicates'];
</script>
<template>
	<Group :label="label">
		<IdsField :model-value="modelValue?.[`${PRE}entity_type`] as string | string[] | undefined" :options="types" :label="t('fields.entity.entity_type')" @update:model-value="set('entity_type', $event)" />
		<div class="ff">
			<label>{{ t('fields.entity.nbt') }}</label>
			<McInput mono :model-value="text('nbt')" :aria-label="t('fields.entity.nbt')" @update:model-value="set('nbt', String($event).trim() || undefined)" />
		</div>
		<Group :label="t('fields.entity.flags')">
			<Optional :keys="FLAGS" :value="flags" prefix="entityFlags" @add="setFlag($event, true)" @remove="setFlag($event, undefined)">
				<template v-for="k in FLAGS" :key="k" #[k]><YesNoField :model-value="flags?.[k]" :label="t(`fields.entityFlags.${k}`)" @update:model-value="setFlag(k, $event)" /></template>
			</Optional>
		</Group>
		<Optional :keys="ENTITY_KEYS" :value="view" prefix="entity" @remove="k => k === 'other' ? emit('update:modelValue', withExtra(modelValue, undefined)) : set(k, undefined)">
			<template #location><LocationField :model-value="view.location" :label="t('fields.entity.location')" @update:model-value="set('location', $event)" /></template>
			<template #stepping_on><LocationField :model-value="view.stepping_on" :label="t('fields.entity.stepping_on')" @update:model-value="set('stepping_on', $event)" /></template>
			<template #distance><DistanceField :model-value="view.distance" :label="t('fields.entity.distance')" @update:model-value="set('distance', $event)" /></template>
			<template #effects><EffectsField :model-value="view.effects" :label="t('fields.entity.effects')" @update:model-value="set('effects', $event)" /></template>
			<template #equipment><EquipmentField :model-value="view.equipment" :label="t('fields.entity.equipment')" @update:model-value="set('equipment', $event)" /></template>
			<template v-for="k in nested" :key="k" #[k]><EntityField :model-value="view[k]" :label="t(`fields.entity.${k}`)" @update:model-value="set(k, $event)" /></template>
			<template #team>
				<div class="ff">
					<label>{{ t('fields.entity.team') }}</label>
					<McInput :model-value="text('team')" :aria-label="t('fields.entity.team')" @update:model-value="set('team', String($event).trim() || undefined)" />
				</div>
			</template>
			<template v-for="k in raw" :key="k" #[k]><JsonField :model-value="view[k]" :label="t(`fields.entity.${k}`)" @update:model-value="set(k, $event)" /></template>
			<template #other><JsonField :model-value="extraOf(modelValue)" :label="t('fields.entity.other')" @update:model-value="emit('update:modelValue', withExtra(modelValue, $event))" /></template>
		</Optional>
	</Group>
</template>
