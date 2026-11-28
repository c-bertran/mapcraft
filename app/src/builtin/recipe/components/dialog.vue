<template>
	<McDialog :open="modal" :title="$t('builtin.recipe.dialog.search')" @update:open="!$event && $emit('close')">
		<McSegmented v-model="kind" :options="options" :aria-label="$t('builtin.recipe.dialog.search')" />
		<McItemPicker :key="kind" :kind="kind" :label="$t('builtin.recipe.dialog.search')" @update:model-value="select" />
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McDialog, McItemPicker, McSegmented } from '@/app/ui';
defineProps<{ modal: boolean }>();
const emit = defineEmits<{ close: [], selected: [value: { type: 'block' | 'item', path: string, selected: string }] }>();
const { t } = useI18n();
const kind = ref<'block' | 'item'>('block');
const options = computed(() => [
	{ value: 'block' as const, label: t('builtin.recipe.dialog.block') },
	{ value: 'item' as const, label: t('builtin.recipe.dialog.item') }
]);
const select = (selected: string) => emit('selected', { type: kind.value, path: '', selected });
</script>
