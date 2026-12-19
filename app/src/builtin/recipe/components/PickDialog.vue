<template>
	<McDialog v-model:open="open" :title="$capitalize($t('builtin.recipe.chooseItem'))" :close-label="$t('builtin.recipe.cancel')">
		<McSegmented v-model="kind" :options="options" :aria-label="$t('builtin.recipe.dialog.search')" />
		<McItemPicker :key="`${kind}${list.length}`" :kind="kind" :disabled="isTag" :label="$capitalize($t('builtin.recipe.dialog.search'))" @update:model-value="select" />
		<template v-if="!single">
			<McCombobox
				:model-value="isTag ? list[0] : null" :options="tags" :disabled="list.length > 0 && !isTag"
				:label="$capitalize($t('builtin.recipe.dialog.tag'))" :placeholder="$t('builtin.recipe.dialog.tag')" @update:model-value="list = [String($event)]"
			/>
			<p class="rc-hint">{{ $t('builtin.recipe.dialog.noMix') }}</p>
			<ul class="rc-chosen">
				<li v-for="id in list" :key="id">
					<ItemTexture v-if="!isTag" :id="id" />
					<McIcon v-else name="sell" :size="18" />
					<span>{{ id }}</span>
					<McButton variant="ghost" :size="24" icon="close" :aria-label="$t('builtin.recipe.removeItem')" @click="list = list.filter((x) => x !== id)" />
				</li>
			</ul>
		</template>
		<template v-if="!single" #footer>
			<McButton variant="primary" :label="$capitalize($t('builtin.recipe.apply'))" @click="apply" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { gameTagIds } from '@/app/gameData';
import { McButton, McCombobox, McDialog, McIcon, McItemPicker, McSegmented } from '@/app/ui';
import ItemTexture from '@/app/ui/form/ItemTexture.vue';
import { ingItems, type Ing } from '@/app/core/gen/recipe';

const open = defineModel<boolean>('open', { default: false });
const props = defineProps<{ current: Ing, single?: boolean }>();
const emit = defineEmits<{ selected: [value: Ing] }>();
const { t } = useI18n();
const kind = ref<'block' | 'item'>('block');
const options = computed(() => (['block', 'item'] as const).map((value) => ({ value, label: t(`builtin.recipe.dialog.${value}`) })));
const list = ref<string[]>([]);
const tags = ref<string[]>([]);
// A list cannot hold a tag: a slot is a list of ids or one tag.
const isTag = computed(() => list.value[0]?.startsWith('#') ?? false);

watch(open, async (o) => {
	if (!o) return;
	list.value = props.single ? [] : ingItems(props.current);
	if (tags.value.length) return;
	tags.value = await gameTagIds('item');
});

const select = (id: string | null) => {
	if (!id) return;
	if (props.single) {
		emit('selected', id);
		open.value = false;
	} else if (!list.value.includes(id)) {
		list.value = [...list.value, id];
	}
};
const apply = () => {
	emit('selected', list.value.length > 1 ? list.value : (list.value[0] ?? ''));
	open.value = false;
};
</script>

<style scoped>
.rc-hint { margin: 0; font-size: 12px; color: var(--text-muted); }
.rc-chosen { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; max-height: 180px; overflow: auto; }
.rc-chosen li { display: flex; align-items: center; gap: 8px; }
.rc-chosen li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-family: var(--font-mono); }
.rc-chosen :deep(.it) { width: 20px; height: 20px; image-rendering: pixelated; }
</style>
