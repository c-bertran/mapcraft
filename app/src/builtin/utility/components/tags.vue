<template>
	<div v-if="shown.length" ref="root" class="utl-tags">
		<div v-for="el of shown" :id="el.id" :key="el.id" class="utl-tag">
			<span class="utl-id">{{ el.tag }}</span>
			<div class="utl-els">
				<template v-for="item in el.els" :key="item.name">
					<a v-if="item.type === 'tags'" class="mc-chip utl-link" :href="`#${item.tag}`" @click.prevent="toTag(item.tag)">
						<span class="ms s16" aria-hidden="true">sell</span>{{ item.name }}
					</a>
					<button v-else type="button" class="utl-cell" :title="repUnderscore(item.name)" :aria-label="repUnderscore(item.name)" @click="copyToClipboard(t, item.name)">
						<img v-if="item.type === 'entity'" :src="entityImage(item.name)" alt="" loading="lazy" @error="$imgErr" />
						<LazyItemTexture v-else :id="item.name" :class="{ 'ed-pixel': item.type === 'items' }" />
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
import { copyToClipboard, entityImage, matches, repUnderscore } from './lib';
import LazyItemTexture from './LazyItemTexture.vue';
import type { tags } from './lib';

const props = defineProps<{ list: tags[], search: string | null }>();
const { t } = useI18n();
const root = ref<HTMLDivElement | null>(null);
const shown = computed(() => props.list.filter((el) => matches(props.search, el.tag)));

const toTag = (id: string | undefined) => {
	if (id) root.value?.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ block: 'start' });
};
</script>
