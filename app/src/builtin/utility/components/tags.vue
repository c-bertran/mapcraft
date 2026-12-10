<template>
	<div v-if="shown.length" ref="root" class="utl-tags">
		<div v-for="el of shown" :id="el.id" :key="el.id" class="utl-tag">
			<span class="id">{{ el.tag }}</span>
			<div class="els">
				<template v-for="item in el.els" :key="item.name">
					<a v-if="item.type === 'tags'" class="mc-chip link" :href="`#${item.tag}`" @click.prevent="toTag(item.tag)">
						<span class="ms s16" aria-hidden="true">sell</span>{{ item.name }}
					</a>
					<button
						v-else type="button" class="cell" :title="`${repUnderscore(item.name)}`"
						:aria-label="repUnderscore(item.name)" @click="copyToClipboard(t, item.name)"
					>
						<img v-if="item.type === 'entity'" :src="genPath(item)" alt="" loading="lazy" @error="$imgErr" />
						<LazyItemTexture v-else :id="item.name" :class="{ pixelated: item.type === 'items' }" />
					</button>
				</template>
			</div>
		</div>
	</div>
	<McEmpty v-else-if="list.length" icon="search_off" :title="$capitalize($t('builtin.utility.empty'))" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McEmpty } from '@/app/ui';
import { toPublic } from '@/app/plugins/app';
import { copyToClipboard, matches, repUnderscore } from './lib';
import LazyItemTexture from './LazyItemTexture.vue';
import type { tags, tagEl } from './lib';

const props = withDefaults(defineProps<{ list: tags[], search?: string | null }>(), { search: null });
const { t } = useI18n();
const root = ref<HTMLDivElement | null>(null);
const shown = computed(() => props.list.filter((el) => matches(props.search, el.tag)));
const genPath = (el: tagEl) => toPublic(`/imgs/minecraft/entity/${el.name.replace('minecraft:', '')}.webp`);

// A nested tag scrolls its own row into view (inside the tab panel, which is the scroll container).
const toTag = (id: string | undefined) => {
	if (id) root.value?.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ block: 'start' });
};
</script>

<style scoped>
.utl-tags { display: grid; }
.utl-tag { display: grid; grid-template-columns: minmax(140px, 25%) minmax(0, 1fr); gap: 12px; align-items: start; padding: 10px 12px; border-top: 1px solid var(--border); scroll-margin-top: 4px; }
.utl-tag:first-child { border-top: 0; }
.id { padding-top: 10px; color: var(--text); font: 400 12.5px/1.4 var(--font-mono); overflow-wrap: anywhere; }
.els { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.cell { width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; padding: 4px; border: 0; border-radius: var(--r-control); background: transparent; cursor: pointer; overflow: hidden; }
.cell:hover { background: var(--bg-hover); }
.cell img { max-width: 100%; max-height: 100%; object-fit: contain; }
.cell:focus-visible, .link:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--accent); }
.link { text-decoration: none; cursor: pointer; font-family: var(--font-mono); }
.link:hover { color: var(--text); border-color: var(--border-strong); }
.pixelated :deep(img) { image-rendering: pixelated; }
</style>
