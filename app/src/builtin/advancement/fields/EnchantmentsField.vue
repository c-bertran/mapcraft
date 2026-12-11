<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton } from '@/app/ui';
import './fields.css';
import { registry } from '../lib/registry';
import IdsField from './IdsField.vue';
import RangeField from './RangeField.vue';
import { useFields } from './i18n';
import { pruneList, same } from './shape';
import type { Enchantment } from './types';

// List of { enchantments, levels }. An empty row stays on screen but is not emitted.
const props = defineProps<{ modelValue?: Enchantment[], label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Enchantment[] | undefined] }>();
const t = useFields();
const options = registry('enchantment').map((id) => `minecraft:${id}`);
const rows = ref<Enchantment[]>(structuredClone(props.modelValue ?? []));
watch(rows, (r) => emit('update:modelValue', pruneList(r)), { deep: true });
watch(() => props.modelValue, (v) => { if (!same(pruneList(rows.value), v)) rows.value = structuredClone(v ?? []); });
</script>
<template>
	<div class="ff-col">
		<span v-if="label" class="ff-gl">{{ label }}</span>
		<div v-for="(r, i) in rows" :key="i" class="ff-opt">
			<div class="ff-grow ff-sub">
				<IdsField v-model="r.enchantments" :options="options" :label="t('fields.enchantment.enchantments')" />
				<RangeField v-model="r.levels" integer :min="1" :label="t('fields.enchantment.levels')" />
			</div>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="t('fields.enchantment.remove')" @click="rows.splice(i, 1)" />
		</div>
		<div><McButton :size="24" icon="add" :label="t('fields.enchantment.add')" @click="rows.push({})" /></div>
	</div>
</template>
