<template>
	<McDialog v-model:open="open" :title="$capitalize($t('builtin.recipe.chooseItem'))" :close-label="$t('builtin.recipe.cancel')">
		<McSegmented v-model="kind" :options="options" :aria-label="$t('builtin.recipe.dialog.search')" />
		<McItemPicker :key="kind" :kind="kind" :label="$capitalize($t('builtin.recipe.dialog.search'))" @update:model-value="select" />
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McDialog, McItemPicker, McSegmented } from '@/app/ui';

const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{ selected: [id: string] }>();
const { t } = useI18n();
const kind = ref<'block' | 'item'>('block');
const options = computed(() => (['block', 'item'] as const).map((value) => ({ value, label: t(`builtin.recipe.dialog.${value}`) })));

const select = (id: string | null) => {
	if (!id) return;
	emit('selected', id);
	open.value = false;
};
</script>
