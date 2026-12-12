<template>
	<div v-if="shown.length" class="utl-grid" :class="kind">
		<button
			v-for="el of shown" :key="el.id" type="button" class="utl-cell"
			:title="`${repUnderscore(el.name)}\n${el.id}`" :aria-label="repUnderscore(el.name)"
			@click="copyToClipboard(t, el.id)"
		>
			<template v-if="kind === 'entity'">
				<img :src="entityImage(el.id)" alt="" loading="lazy" @error="$imgErr" />
				<span class="ed-name">{{ repUnderscore(el.name) }}</span>
			</template>
			<LazyItemTexture v-else :id="el.id" :class="{ 'ed-pixel': kind === 'items' }" />
		</button>
	</div>
	<McEmpty v-else-if="list.length" icon="search_off" :title="$capitalize($t('builtin.utility.empty'))" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McEmpty } from '@/app/ui';
import { copyToClipboard, entityImage, matches, repUnderscore } from './lib';
import LazyItemTexture from './LazyItemTexture.vue';
import type { list, tabsType } from './lib';

const props = defineProps<{ list: list[], kind: tabsType, search: string | null }>();
const { t } = useI18n();
const shown = computed(() => props.list.filter((el) => matches(props.search, el.name, el.id)));
</script>
