<template>
	<div v-if="shown.length" class="utl-grid">
		<button
			v-for="el of shown" :key="el.id" type="button" class="utl-cell"
			:title="`${repUnderscore(el.name)}\n${el.id}`" :aria-label="repUnderscore(el.name)"
			@click="copyToClipboard(t, el.id)"
		>
			<LazyItemTexture :id="el.id" :class="{ pixelated: item }" />
		</button>
	</div>
	<McEmpty v-else-if="list.length" icon="search_off" :title="$capitalize($t('builtin.utility.empty'))" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McEmpty } from '@/app/ui';
import { copyToClipboard, matches, repUnderscore } from './lib';
import LazyItemTexture from './LazyItemTexture.vue';
import type { list } from './lib';

const props = withDefaults(defineProps<{ list: list[], item?: boolean, search?: string | null }>(), { item: false, search: null });
const { t } = useI18n();
const shown = computed(() => props.list.filter((el) => matches(props.search, el.name, el.id)));
</script>

<style scoped>
.utl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 4px; padding: 12px; }
.utl-cell { aspect-ratio: 1; display: flex; align-items: center; justify-content: center; padding: 4px; border: 0; border-radius: var(--r-control); background: transparent; cursor: pointer; overflow: hidden; }
.utl-cell:hover { background: var(--bg-hover); }
.utl-cell:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--accent); }
.pixelated { padding: 4px; image-rendering: pixelated; }
.pixelated :deep(img) { image-rendering: pixelated; }
</style>
