<template>
	<McInput
		:model-value="search" @update:model-value="search = String($event)"
		:debounce="500"
		:label="$capitalize($t('builtin.utility.search'))"
		class="p-4"
	/>
	<McTabs :model-value="tab" :tabs="tabItems" @update:model-value="tab = $event as tabsType">
		<template #blocks>
			<blocks-items :list="blocksList" :search="search" />
		</template>
		<template #items>
			<blocks-items :list="itemsList" :item="true" :search="search" />
		</template>
		<template #entities>
			<entity :list="entitiesList" :search="search" />
		</template>
		<template #tags>
			<tags-component :list="tagsList" :search="search" />
		</template>
	</McTabs>
</template>

<script lang="ts">
import { gameList, gameTags } from '@/app/gameData';
import { computed, defineComponent, onBeforeMount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McTabs } from '@/app/ui';
import { capitalize } from '@/app/plugins/app';
import { tabsType, list, tags } from './components/lib';

import blocksItems from './components/blocksItems.vue';
import tagsComponent from './components/tags.vue';
import entity from './components/entity.vue';

interface genTag {
  [index: string]: string[];
}

export default defineComponent({
	name: 'Utility',
	components: {
		McInput, McTabs,
		blocksItems,
		tagsComponent,
		entity
	},
	setup () {
		const { t } = useI18n();
		const tabItems = computed(() => ['blocks', 'items', 'entities', 'tags'].map(value => ({ value, label: capitalize(t(`builtin.utility.${value}`)) })));
		const tab = ref<tabsType>('blocks');
		const search = ref<string | null>(null);
		const blocksList = ref<list[]>([]);
		const entitiesList = ref<list[]>([]);
		const itemsList = ref<list[]>([]);
		const tagsList = ref<tags[]>([]);

		const generateTag = (tags: genTag) => {
			const getEl = (id: string): { type: tabsType, path: string | undefined } | undefined => {
				for (const el of blocksList.value) {
					if (el.id === id)
						return { type: 'blocks', path: el.path };
				}
				for (const el of itemsList.value) {
					if (el.id === id)
						return { type: 'items', path: el.path };
				}
				for (const el of entitiesList.value) {
					if (el.id === id)
						return { type: 'entity', path: el.path };
				}
				return undefined;
			};
			const isTag = new RegExp('^#.+');

			for (const col in tags) {
				const temp: tags = {} as tags;
				temp.id = `list_${col}`;
				temp.tag = col;
				temp.els = [];
				if (!Object.prototype.hasOwnProperty.call(tags, col))
					continue;
				for (const row in tags[col]) {
					if (!Object.prototype.hasOwnProperty.call(tags[col], row))
						continue;
					const name = tags[col][row];
					if (isTag.test(name)) {
						temp.els.push({
							href: undefined,
							tag: `#list_${name.substring(1)}`,
							type: 'tags',
							name
						});
					} else {
						const el = getEl(name);
						temp.els.push({
							href: (el)
								? el.path
								: undefined,
							tag: undefined,
							type: (el)
								? el.type
								: 'items',
							name
						});
					}
				}
				tagsList.value.push(temp);
			}
		};

		onBeforeMount(() => {
			Promise.all([
				gameList('block').then((d) => blocksList.value = d),
				gameList('item').then((d) => itemsList.value = d),
				gameList('entity_type').then((d) => entitiesList.value = d)
			])
				.then(gameTags).then(generateTag).catch(console.error);

			watch(tab, (after) => {
				if (after)
					search.value = null;
			});
		});

		return {
			tabItems,
			tab,
			search,
			blocksList,
			entitiesList,
			itemsList,
			tagsList
		};
	}
});
</script>
