<template>
	<McTabs :model-value="tab" :tabs="tabItems" class="utl-root" @update:model-value="tab = $event as tabsType">
		<template #actions>
			<McInput
				:model-value="search" :debounce="300" :placeholder="$capitalize($t('builtin.utility.search'))"
				class="utl-search" @update:model-value="search = String($event)"
			/>
		</template>
		<template #blocks><Grid :list="blocksList" kind="blocks" :search="search" /></template>
		<template #items><Grid :list="itemsList" kind="items" :search="search" /></template>
		<template #entities><Grid :list="entitiesList" kind="entity" :search="search" /></template>
		<template #tags><Tags :list="tagsList" :search="search" /></template>
	</McTabs>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { gameList, gameTags } from '@/app/gameData';
import { McInput, McTabs } from '@/app/ui';
import { capitalize } from '@/app/plugins/app';
import type { list, tabsType, tags } from './components/lib';
import Grid from './components/grid.vue';
import Tags from './components/tags.vue';
import './components/utility.css';

defineOptions({ name: 'Utility' });

const { t } = useI18n();
const ICONS: Record<string, string> = { blocks: 'deployed_code', items: 'diamond', entities: 'pets', tags: 'sell' };
const tabItems = computed(() => Object.entries(ICONS).map(([value, icon]) => ({
	value, icon, kind: 'k-utl', label: capitalize(t(`builtin.utility.${value}`))
})));
const tab = ref<tabsType>('blocks');
const search = ref<string | null>(null);
// shallowRef: walking thousands of entries through reactive proxies cost about 2 s per opening.
const blocksList = shallowRef<list[]>([]);
const entitiesList = shallowRef<list[]>([]);
const itemsList = shallowRef<list[]>([]);
const tagsList = shallowRef<tags[]>([]);

const generateTag = (data: Record<string, string[]>) => {
	const typeOf = new Map<string, tabsType>();
	for (const [type, lst] of [['entity', entitiesList], ['items', itemsList], ['blocks', blocksList]] as const) {
		for (const el of lst.value) typeOf.set(el.id, type);
	}
	tagsList.value = Object.entries(data).map(([col, values]) => ({
		id: `list_${col}`,
		tag: col,
		els: values.map((name) => (name.startsWith('#') && name.length > 1
			? { type: 'tags' as const, tag: `list_${name.substring(1)}`, name }
			: { type: typeOf.get(name) ?? 'items', name }))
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
