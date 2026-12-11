<template>
	<!-- Placeholder: the tab canvas (components/canvas/) replaces this file's content later. -->
	<div class="adv-slot">
		<h4>{{ $t('builtin.advancement.main.canvas.title') }}</h4>
		<p class="adv-muted">{{ $t('builtin.advancement.main.canvas.hint') }}</p>
		<ul v-if="root" class="adv-outline">
			<OutlineItem :node="root" :selected="selected" @select="$emit('select', $event)" />
		</ul>
		<div v-else class="adv-muted">{{ $t('builtin.advancement.main.canvas.empty') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Advancement } from '@/app/core/mapFile';
import { buildTabs } from '../ops';
import OutlineItem from './OutlineItem.vue';

// The tab that holds `selected`: the root of its parent chain, shown as an indented outline.
const props = defineProps<{ list: Advancement[], selected: number }>();
defineEmits<{ select: [id: number] }>();
const root = computed(() => {
	const has = (n: ReturnType<typeof buildTabs>[number]): boolean => n.adv.id === props.selected || n.children.some(has);
	return buildTabs(props.list).find(has);
});
</script>

<style scoped>
.adv-slot { padding: 16px; overflow: auto; height: 100%; }
.adv-outline { list-style: none; padding: 0; margin: 12px 0 0; }
.adv-muted { color: var(--text-muted); font-size: 11.5px; }
</style>
