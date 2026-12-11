<script setup lang="ts">
import { ref, watch } from 'vue';
import { McInput } from '@/app/ui';
import './fields.css';
import { useFields } from './i18n';
import { parseJsonObject, same, type Obj } from './shape';

// Raw JSON object, validated when the field loses focus (the model only changes on a valid text).
const props = defineProps<{ modelValue?: Obj, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Obj | undefined] }>();
const t = useFields();
const show = (v: Obj | undefined) => v === undefined ? '' : JSON.stringify(v, null, 2);
const text = ref(show(props.modelValue));
const error = ref<string>();
function commit() {
	const r = parseJsonObject(text.value);
	error.value = r.error === 'json' ? t('fields.common.invalidJson') : r.error === 'object' ? t('fields.common.notObject') : undefined;
	if (!r.error) emit('update:modelValue', r.value);
}
watch(() => props.modelValue, (v) => { if (!error.value && !same(parseJsonObject(text.value).value, v)) text.value = show(v); });
</script>
<template>
	<div class="ff top" :class="{ bare: !label }">
		<label v-if="label">{{ label }}</label>
		<McInput mono :rows="4" :model-value="text" :error="error" @update:model-value="text = String($event)" @focusout="commit" />
	</div>
</template>
