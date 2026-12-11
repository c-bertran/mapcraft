<script setup lang="ts">
import { computed } from 'vue';
import { McCombobox, McItemPicker, McTags } from '@/app/ui';
import './fields.css';
import { useFields } from './i18n';
import { idsOf, idsValue, tagInList } from './ids';
import type { Ids } from './types';

// An id, a #tag or a list of ids. `kind`: registry picker (items, blocks); `options`: a fixed id list; `single`: one id only.
const props = defineProps<{ modelValue?: Ids, label?: string, kind?: 'item' | 'block', options?: string[], single?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: Ids | undefined] }>();
const t = useFields();
const ids = computed(() => idsOf(props.modelValue));
const set = (list: string[]) => emit('update:modelValue', idsValue(list, props.single));
const add = (id: string) => set([...new Set([...ids.value, id])]);
</script>
<template>
	<div class="ff top" :class="{ bare: !label }">
		<label v-if="label">{{ label }}</label>
		<div class="ff-col">
			<McItemPicker v-if="kind" :model-value="null" :kind="kind" :placeholder="t('fields.ids.pick')" @update:model-value="add" />
			<McCombobox v-else-if="options" :model-value="null" :options="options" :placeholder="t('fields.ids.pick')" @update:model-value="add" />
			<McTags :model-value="ids" :placeholder="t('fields.ids.type')" @update:model-value="set" />
			<span v-if="tagInList(ids)" class="mc-help error" role="alert">{{ t('fields.ids.tagInList') }}</span>
		</div>
	</div>
</template>
