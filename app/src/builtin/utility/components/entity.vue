<template>
	<div v-if="shown.length" class="utl-grid">
		<button
			v-for="el of shown" :key="el.id" type="button" class="utl-cell"
			:title="`${repUnderscore(el.name)}\n${el.id}`" :aria-label="repUnderscore(el.name)"
			@click="copyToClipboard(t, el.id)"
		>
			<img :src="genPath(el)" alt="" loading="lazy" @error="$imgErr" />
			<span class="name">{{ repUnderscore(el.name) }}</span>
		</button>
	</div>
	<McEmpty v-else-if="list.length" icon="search_off" :title="$capitalize($t('builtin.utility.empty'))" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McEmpty } from '@/app/ui';
import { toPublic } from '@/app/plugins/app';
import { copyToClipboard, matches, repUnderscore } from './lib';
import type { list } from './lib';

const props = withDefaults(defineProps<{ list: list[], search?: string | null }>(), { search: null });
const { t } = useI18n();
const shown = computed(() => props.list.filter((el) => matches(props.search, el.name, el.id)));
const genPath = (el: list) => toPublic(`/imgs/minecraft/entity/${el.id.replace('minecraft:', '')}.webp`);
</script>

<style scoped>
.utl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px; padding: 12px; }
.utl-cell { display: grid; grid-template-rows: 64px auto; justify-items: center; align-items: center; gap: 4px; padding: 8px 4px 6px; border: 1px solid var(--border); border-radius: var(--r-control); background: var(--bg-sunken); color: var(--text-muted); font: 400 var(--fs-sm)/1.2 var(--font-ui); cursor: pointer; min-width: 0; }
.utl-cell:hover { background: var(--bg-hover); color: var(--text); }
.utl-cell:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--accent); }
.utl-cell img { max-width: 100%; max-height: 64px; object-fit: contain; }
.name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
