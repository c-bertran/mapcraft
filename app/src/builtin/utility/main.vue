<template>
	<McTabs :model-value="tab" :tabs="tabItems" class="utl-root" @update:model-value="tab = $event as tabsType">
		<template #actions>
			<McInput
				:model-value="search" :debounce="300"
				:placeholder="$capitalize($t('builtin.utility.search'))"
				class="utl-search"
				@update:model-value="search = String($event)"
			/>
		</template>
		<template #blocks>
			<BlocksItems :list="blocksList" :search="search" />
		</template>
		<template #items>
			<BlocksItems :list="itemsList" :item="true" :search="search" />
		</template>
		<template #entities>
			<Entity :list="entitiesList" :search="search" />
		</template>
		<template #tags>
			<Tags :list="tagsList" :search="search" />
		</template>
	</McTabs>
</template>

<script setup lang="ts">
import { gameList, gameTags } from '@/app/gameData';
import { computed, onBeforeMount, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McTabs } from '@/app/ui';
import { capitalize } from '@/app/plugins/app';
import type { tabsType, list, tags } from './components/lib';
import BlocksItems from './components/blocksItems.vue';
import Tags from './components/tags.vue';
import Entity from './components/entity.vue';

// Browse the game's blocks, items, entities and tags; a click copies the id (or tag) to the clipboard.
defineOptions({ name: 'Utility' });

const { t } = useI18n();
const ICONS: Record<string, string> = { blocks: 'deployed_code', items: 'diamond', entities: 'pets', tags: 'sell' };
const tabItems = computed(() => ['blocks', 'items', 'entities', 'tags'].map((value) => ({
	value, icon: ICONS[value], kind: 'k-utl', label: capitalize(t(`builtin.utility.${value}`))
})));
const tab = ref<tabsType>('blocks');
const search = ref<string | null>(null);
// Thousands of entries replaced as a whole, never edited: shallowRef keeps them out of deep reactivity
// (walking them through reactive proxies cost about 2 s per opening).
const blocksList = shallowRef<list[]>([]);
const entitiesList = shallowRef<list[]>([]);
const itemsList = shallowRef<list[]>([]);
const tagsList = shallowRef<tags[]>([]);

// A tag's values point either to another tag (#kind_name) or to a block, item or entity of the lists above.
const generateTag = (data: Record<string, string[]>) => {
	const byId = new Map<string, { type: tabsType, path: string | undefined }>();
	// First list wins, as the old lookup order: blocks, then items, then entities.
	for (const [type, lst] of [['entity', entitiesList.value], ['items', itemsList.value], ['blocks', blocksList.value]] as const)
		for (const el of lst) byId.set(el.id, { type, path: el.path });
	tagsList.value = Object.entries(data).map(([col, values]) => ({
		id: `list_${col}`,
		tag: col,
		els: values.map((name) => {
			if (name.startsWith('#') && name.length > 1)
				return { href: undefined, tag: `list_${name.substring(1)}`, type: 'tags', name };
			const el = byId.get(name);
			return { href: el?.path, tag: undefined, type: el?.type ?? 'items', name };
		})
	}));
};

onBeforeMount(() => {
	Promise.all([
		gameList('block').then((d) => blocksList.value = d),
		gameList('item').then((d) => itemsList.value = d),
		gameList('entity_type').then((d) => entitiesList.value = d)
	])
		.then(gameTags).then(generateTag).catch(console.error);
});

watch(tab, () => { search.value = null; });
</script>

<style scoped>
.utl-root { height: 100%; }
.utl-search { width: 240px; margin-bottom: .5em; }
</style>
