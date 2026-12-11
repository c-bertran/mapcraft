<script setup lang="ts">
import './fields.css';
import { McSegmented } from '@/app/ui';
import BlockField from './BlockField.vue';
import DimensionField from './DimensionField.vue';
import DistanceField from './DistanceField.vue';
import FluidField from './FluidField.vue';
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import LightField from './LightField.vue';
import Optional from './Optional.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Location } from './types';

// Location predicate: block, biomes, structures, dimension first; the rest behind "Add condition".
const props = defineProps<{ modelValue?: Location, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Location | undefined] }>();
const t = useFields();
const set = (k: keyof Location, v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
const flags = ['smokey', 'can_see_sky'] as const;
const yesNo = [{ label: t('fields.location.yes'), value: 'yes' }, { label: t('fields.location.no'), value: 'no' }];
// A flag has no "unset" in its row: it starts at yes, the remove button unsets it.
const added = (k: string) => { if ((flags as readonly string[]).includes(k)) set(k as keyof Location, true); };
</script>
<template>
	<Group :label="label">
		<BlockField :model-value="modelValue?.block" :label="t('fields.location.block')" @update:model-value="set('block', $event)" />
		<IdsField :model-value="modelValue?.biomes" :label="t('fields.location.biomes')" @update:model-value="set('biomes', $event)" />
		<IdsField :model-value="modelValue?.structures" :label="t('fields.location.structures')" @update:model-value="set('structures', $event)" />
		<DimensionField :model-value="modelValue?.dimension" :label="t('fields.location.dimension')" @update:model-value="set('dimension', $event)" />
		<Optional
			:keys="['position', 'fluid', 'light', 'smokey', 'can_see_sky']" :value="modelValue" prefix="location"
			@add="added" @remove="set($event as keyof Location, undefined)"
		>
			<template #position><DistanceField :keys="['x', 'y', 'z']" :model-value="modelValue?.position" :label="t('fields.location.position')" @update:model-value="set('position', $event)" /></template>
			<template #fluid><FluidField :model-value="modelValue?.fluid" :label="t('fields.location.fluid')" @update:model-value="set('fluid', $event)" /></template>
			<template #light><LightField :model-value="modelValue?.light" :label="t('fields.location.light')" @update:model-value="set('light', $event)" /></template>
			<template v-for="k in flags" :key="k" #[k]>
				<div class="ff">
					<label>{{ t(`fields.location.${k}`) }}</label>
					<McSegmented :model-value="modelValue?.[k] === false ? 'no' : 'yes'" :options="yesNo" :aria-label="t(`fields.location.${k}`)" @update:model-value="set(k, $event === 'yes')" />
				</div>
			</template>
		</Optional>
	</Group>
</template>
