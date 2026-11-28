<template>
	<DialogRoot v-model:open="open">
		<DialogPortal>
			<DialogOverlay class="mc-dialog-scrim" />
			<DialogContent class="pal" aria-describedby="" @open-auto-focus.prevent="input?.focus()">
				<DialogTitle class="sr">{{ $t('components.palette.title') }}</DialogTitle>
				<div class="in">
					<span class="ms dim" aria-hidden="true">search</span>
					<input
						ref="input" v-model="query" role="combobox" aria-expanded="true" aria-controls="pal-list"
						:placeholder="$t('components.palette.placeholder')"
						@keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="run(results[index])"
					>
					<kbd>Esc</kbd>
				</div>
				<div id="pal-list" role="listbox" class="list">
					<div
						v-for="(e, i) in results" :key="e.id" role="option" :aria-selected="i === index"
						class="res" :class="{ on: i === index }" @mousemove="index = i" @click="run(e)"
					>
						<span class="ms" aria-hidden="true">{{ e.icon }}</span>
						<span class="lbl">{{ e.label }}</span>
						<small>{{ e.kind }}</small>
						<kbd v-if="e.shortcut">{{ e.shortcut }}</kbd>
					</div>
					<p v-if="!results.length" class="none">{{ $t('components.palette.empty') }}</p>
				</div>
				<div class="foot">
					<span>↑↓ {{ $t('components.palette.navigate') }}</span>
					<span>↵ {{ $t('components.palette.open') }}</span>
					<span>? {{ $t('components.palette.cheat.title').toLowerCase() }}</span>
				</div>
			</DialogContent>
		</DialogPortal>
	</DialogRoot>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui';
import '@/app/ui/ui.css';
import { builtinList } from '@/builtin/front';
import { mapStore } from '@/store/map';
import { loadMapData } from '@/app/mapData';
import type { MapData } from '@/app/core/mapFile';
import { buildEntries, rank, type Entry } from '@/app/palette';
import { goTarget } from './go';

const open = defineModel<boolean>('open', { default: false });
// `undo` becomes true once app-level undo exists (T7.5).
const props = defineProps<{ undo?: boolean }>();
const emit = defineEmits<{ action: [id: string] }>();

const { t } = useI18n();
const query = ref('');
const index = ref(0);
const input = ref<HTMLInputElement>();
const map = ref<MapData>();

const entries = computed(() => buildEntries({
	editors: builtinList.map(({ name, path, icon }) => ({ name, path, icon })),
	map: map.value,
	t: (k) => t(k),
	undo: props.undo,
}));
const results = computed(() => rank(entries.value, query.value).slice(0, 50));

const move = (d: number) => {
	if (results.value.length) index.value = (index.value + d + results.value.length) % results.value.length;
};
const run = (e?: Entry) => {
	if (!e) return;
	open.value = false;
	if ('action' in e.target) emit('action', e.target.action);
	else goTarget(e.target);
};

watch(query, () => { index.value = 0; });
watch(open, (o) => {
	if (!o) return;
	query.value = '';
	// Re-read on each open so edits made in an editor show up; no map open => editors and actions only.
	map.value = undefined;
	const dir = mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
	loadMapData(dir).then((m) => { map.value = m; }).catch((e) => console.error('palette', e));
});
</script>

<style scoped>
.pal { position: fixed; z-index: 2000; left: 50%; top: 14vh; transform: translateX(-50%); width: min(560px, calc(100vw - 32px)); background: var(--bg-elevated); color: var(--text); border-radius: 10px; box-shadow: var(--shadow-pop); overflow: hidden; outline: none; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.in { height: 44px; display: flex; align-items: center; gap: 10px; padding: 0 14px; border-bottom: 1px solid var(--border); font-size: 15px; }
.in input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: inherit; font: inherit; }
.dim { color: var(--text-faint); }
.list { max-height: 50vh; overflow-y: auto; padding: 4px 0; }
.res { height: 32px; display: flex; align-items: center; gap: 10px; padding: 0 14px; font-size: var(--fs-base); cursor: default; }
.res.on { background: var(--bg-hover); }
.res .ms { font-size: 18px; color: var(--text-muted); }
.res .lbl { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.res small { color: var(--text-faint); font-size: 12px; }
.none { margin: 0; padding: 12px 14px; color: var(--text-faint); }
.foot { display: flex; gap: 14px; padding: 7px 14px; border-top: 1px solid var(--border); font-size: 11.5px; color: var(--text-faint); }
</style>
