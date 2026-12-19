<template>
	<McDialog v-model:open="open" :title="$capitalize($t('builtin.recipe.chooseItem'))" :close-label="$t('builtin.recipe.cancel')">
		<McSegmented v-model="kind" :options="options" :aria-label="$t('builtin.recipe.dialog.search')" />
		<McItemPicker :key="`${kind}${list.length}`" :kind="kind" :disabled="isTag" :label="$capitalize($t('builtin.recipe.dialog.search'))" @update:model-value="select" />
		<template v-if="!single">
			<McCombobox :model-value="isTag ? list[0] : null" :options="tags" :disabled="list.length > 0 && !isTag" :label="$capitalize($t('builtin.recipe.dialog.tag'))" :placeholder="$t('builtin.recipe.dialog.tag')" :help="$t('builtin.recipe.dialog.noMix')" @update:model-value="list = [String($event)]" />
			<div v-for="id in list" :key="id" class="row gap-2 align-center">
				<span class="grow mono">{{ id }}</span>
				<McButton variant="ghost" :size="24" icon="close" :aria-label="$t('builtin.recipe.removeItem')" @click="list = list.filter((x) => x !== id)" />
			</div>
			<McButton variant="primary" :label="$capitalize($t('builtin.recipe.apply'))" @click="apply()" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { gameTagIds } from '@/app/gameData';
import { McButton, McCombobox, McDialog, McItemPicker, McSegmented } from '@/app/ui';
import { ingItems, type Ing } from '@/app/core/gen/recipe';

const open = defineModel<boolean>('open', { default: false });
const props = defineProps<{ current: Ing, single?: boolean }>();
const emit = defineEmits<{ selected: [value: Ing] }>();
const { t } = useI18n();
const kind = ref<'block' | 'item'>('block');
const options = computed(() => (['block', 'item'] as const).map((value) => ({ value, label: t(`builtin.recipe.dialog.${value}`) })));
// Created on each open (see main.vue). A slot is a list of ids or one tag, never both.
const list = ref(props.single ? [] : ingItems(props.current));
const tags = ref<string[]>([]);
void gameTagIds('item').then((ids) => { tags.value = ids; });
const isTag = computed(() => list.value[0]?.startsWith('#'));

const select = (id: string | null) => {
	if (!id) return;
	if (props.single) return apply([id]);
	if (!list.value.includes(id)) list.value.push(id);
};
const apply = (v = list.value) => {
	emit('selected', v.length > 1 ? v : (v[0] ?? ''));
	open.value = false;
};
</script>
