<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton } from '@/app/ui';
import './fields.css';
import { registry } from '../lib/registry';
import { effectsOf, rowsOf } from './effects';
import Group from './Group.vue';
import IdsField from './IdsField.vue';
import RangeField from './RangeField.vue';
import YesNoField from './YesNoField.vue';
import { useFields } from './i18n';
import { same } from './shape';
import type { Effects } from './types';

// { effect id: { amplifier, duration, ambient, visible } }. Rows being typed stay here until they have an id.
const props = defineProps<{ modelValue?: Effects, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Effects | undefined] }>();
const t = useFields();
const options = registry('mob_effect').map((id) => `minecraft:${id}`);
const rows = ref(rowsOf(props.modelValue));
watch(rows, (r) => emit('update:modelValue', effectsOf(r)), { deep: true });
watch(() => props.modelValue, (v) => { if (!same(effectsOf(rows.value), v)) rows.value = rowsOf(v); });
</script>
<template>
	<Group :label="label">
		<div v-for="(r, i) in rows" :key="i" class="ff-opt">
			<div class="ff-grow">
				<Group>
					<IdsField single :options="options" :model-value="r.id || undefined" :label="t('fields.effects.effect')" @update:model-value="r.id = String($event ?? '')" />
					<RangeField integer :model-value="r.amplifier" :label="t('fields.effects.amplifier')" @update:model-value="r.amplifier = $event" />
					<RangeField integer :min="0" :model-value="r.duration" :label="t('fields.effects.duration')" @update:model-value="r.duration = $event" />
					<YesNoField :model-value="r.ambient" :label="t('fields.effects.ambient')" @update:model-value="r.ambient = $event" />
					<YesNoField :model-value="r.visible" :label="t('fields.effects.visible')" @update:model-value="r.visible = $event" />
				</Group>
			</div>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="t('fields.effects.remove')" @click="rows.splice(i, 1)" />
		</div>
		<div><McButton :size="24" icon="add" :label="t('fields.effects.add')" @click="rows.push({ id: '' })" /></div>
	</Group>
</template>
