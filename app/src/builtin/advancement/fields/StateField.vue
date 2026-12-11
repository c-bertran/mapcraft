<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton, McInput, McSwitch } from '@/app/ui';
import './fields.css';
import { useFields } from './i18n';
import { same } from './shape';
import { rowsOf, stateOf } from './state';
import type { State } from './types';

// Block state properties: { property: 'value' | { min, max } }. Rows being typed stay here until they are complete.
const props = defineProps<{ modelValue?: State, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: State | undefined] }>();
const t = useFields();
const rows = ref(rowsOf(props.modelValue));
watch(rows, (r) => emit('update:modelValue', stateOf(r)), { deep: true });
watch(() => props.modelValue, (v) => { if (!same(stateOf(rows.value), v)) rows.value = rowsOf(v); });
</script>
<template>
	<div class="ff top" :class="{ bare: !label }">
		<label v-if="label">{{ label }}</label>
		<div class="ff-col">
			<div v-for="(r, i) in rows" :key="i" class="ff-row">
				<McInput :model-value="r.key" mono :placeholder="t('fields.state.key')" :aria-label="t('fields.state.key')" @update:model-value="r.key = String($event)" />
				<McInput v-if="!r.range" mono :model-value="r.value" :placeholder="t('fields.state.value')" :aria-label="t('fields.state.value')" @update:model-value="r.value = String($event)" />
				<template v-else>
					<McInput mono :model-value="r.min" :placeholder="t('fields.range.min')" @update:model-value="r.min = String($event)" />
					<McInput mono :model-value="r.max" :placeholder="t('fields.range.max')" @update:model-value="r.max = String($event)" />
				</template>
				<McSwitch v-model="r.range" :label="t('fields.range.range')" />
				<McButton variant="ghost" :size="24" icon="delete" :aria-label="t('fields.state.remove')" @click="rows.splice(i, 1)" />
			</div>
			<div><McButton :size="24" icon="add" :label="t('fields.state.add')" @click="rows.push({ key: '', range: false, value: '', min: '', max: '' })" /></div>
		</div>
	</div>
</template>
