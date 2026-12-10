<template>
	<aside class="rc-list">
		<div class="rc-head">
			<span>{{ $t('builtin.recipe.list') }}</span>
			<McButton variant="ghost" :size="24" icon="add" :aria-label="$t('builtin.recipe.newRecipe')" :title="$t('builtin.recipe.newRecipe')" @click="$emit('create')" />
		</div>
		<McList v-if="count" class="rc-items" :aria-label="$t('builtin.recipe.menu.name')">
			<template v-for="group in recipeList" :key="group.group">
				<McRow v-if="group.el.length && recipeList.length > 1" group icon="folder">{{ group.group }}</McRow>
				<McRow
					v-for="item in group.el" :key="item.name" :level="recipeList.length > 1 ? 2 : undefined"
					:selected="selectedRecipeName === item.name" @click="$emit('select', item.name)"
				>
					<img class="rc-ico" :src="$toPublic('imgs/minecraft/' + stationOf(item.station).image)" alt="" />
					<span class="rc-name">{{ item.name }}</span>
				</McRow>
			</template>
		</McList>
		<McEmpty v-else icon="grid_on" :title="$t('builtin.recipe.emptyList')">{{ $t('builtin.recipe.emptyListHint') }}</McEmpty>
	</aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McButton, McEmpty, McList, McRow } from '@/app/ui';
import { recipeList, selectedRecipeName } from '../store';
import { stationOf } from '../interface';

defineEmits<{ select: [name: string], create: [] }>();
const count = computed(() => recipeList.value.reduce((n, g) => n + g.el.length, 0));
</script>

<style scoped>
.rc-list { height: 100%; display: flex; flex-direction: column; background: var(--bg-panel); min-width: 0; }
.rc-items { padding: 4px; overflow: auto; flex: 1; align-content: start; }
.rc-ico { width: 18px; height: 18px; object-fit: contain; image-rendering: pixelated; flex: none; }
.rc-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-family: var(--font-mono); font-size: 12.5px; }
</style>
