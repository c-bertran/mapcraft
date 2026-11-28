<template>
	<div role="listbox" :aria-label="$t('builtin.recipe.menu.name')">
		<template v-for="group in recipeList" :key="group.group">
			<div v-if="group.el.length" class="group">{{ group.group }}</div>
			<McRow v-for="item in group.el" :key="item.name" :selected="selectedRecipeName === item.name" @click="$emit('select', item)"><img class="station-icon" :src="$toPublic('imgs/minecraft/' + icon(item.name))" alt="" />{{ item.name }}</McRow>
		</template>
	</div>
</template>
<script setup lang="ts">
import { McRow } from '@/app/ui';
import { readType } from '@/app/core/gen/recipe';
import { recipeList, recipeData, selectedRecipeName } from '../store';
defineEmits<{ select: [item: { name: string }] }>();
function icon(name: string): string {
	const data = recipeData(name);
	const type = data ? readType(data) : '';
	const images: Record<string, string> = {
		player: 'player.png', crafting: 'block/crafting_table.webp',
		'minecraft:smelting': 'block/furnace.webp', 'minecraft:blasting': 'block/blast_furnace.webp',
		'minecraft:campfire_cooking': 'block/campfire.webp', 'minecraft:smoking': 'block/smoker.webp',
		'minecraft:stonecutting': 'block/stonecutter.webp', 'minecraft:smithing': 'block/smithing_table.webp'
	};
	return images[type] ?? 'block/crafting_table.webp';
}
</script>
<style scoped>.group { padding: 12px 8px 4px; color: var(--text-muted); font-size: 0.85em; }.station-icon { width: 20px; height: 20px; object-fit: contain; image-rendering: pixelated; margin-right: 6px; }</style>
