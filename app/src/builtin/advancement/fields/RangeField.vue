<script setup lang="ts">
import { ref, watch } from 'vue';
import { McInput, McSwitch } from '@/app/ui';
import './fields.css';
import { useFields } from './i18n';
import { draftOf, rangeOf, toNum, type Range } from './range';
import { same } from './shape';

// v-model: a number, a { min?, max? } range, or undefined. `integer`: whole numbers only.
const props = defineProps<{ modelValue?: Range, label?: string, integer?: boolean, exact?: boolean, min?: number, max?: number }>();
const emit = defineEmits<{ 'update:modelValue': [value: Range | undefined] }>();
const t = useFields();
const draft = ref(draftOf(props.modelValue));
watch(draft, (d) => emit('update:modelValue', rangeOf(d)), { deep: true });
watch(() => props.modelValue, (v) => { if (!same(rangeOf(draft.value), v)) draft.value = draftOf(v); });
</script>
<template>
	<div class="ff" :class="{ bare: !label }">
		<label v-if="label">{{ label }}</label>
		<div class="ff-row">
			<McInput
				type="number" mono :model-value="draft.min" :min="min" :max="max" :step="integer ? 1 : undefined"
				:placeholder="draft.range ? t('fields.range.min') : undefined" :aria-label="label"
				@update:model-value="draft.min = toNum($event, !!integer)"
			/>
			<McInput
				v-if="draft.range" type="number" mono :model-value="draft.max" :min="min" :max="max" :step="integer ? 1 : undefined"
				:placeholder="t('fields.range.max')" @update:model-value="draft.max = toNum($event, !!integer)"
			/>
			<McSwitch v-if="!exact" v-model="draft.range" :label="t('fields.range.range')" />
		</div>
	</div>
</template>
