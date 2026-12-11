<script setup lang="ts">
import './fields.css';
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import Optional from './Optional.vue';
import StateField from './StateField.vue';
import { McInput } from '@/app/ui';
import { useFields } from './i18n';
import { setKey } from './shape';
import type { Block } from './types';

// Block predicate { blocks, state, nbt }: blocks and state first, nbt behind "Add condition".
const props = defineProps<{ modelValue?: Block, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Block | undefined] }>();
const t = useFields();
const set = (k: keyof Block, v: unknown) => emit('update:modelValue', setKey(props.modelValue, k, v));
</script>
<template>
	<Group :label="label">
		<IdsField :model-value="modelValue?.blocks" kind="block" :label="t('fields.block.blocks')" @update:model-value="set('blocks', $event)" />
		<StateField :model-value="modelValue?.state" :label="t('fields.block.state')" @update:model-value="set('state', $event)" />
		<Optional :keys="['nbt']" :value="modelValue" prefix="block" @remove="set('nbt', undefined)">
			<template #nbt>
				<div class="ff">
					<label>{{ t('fields.block.nbt') }}</label>
					<McInput mono :model-value="modelValue?.nbt" @update:model-value="set('nbt', String($event))" />
				</div>
			</template>
		</Optional>
	</Group>
</template>
