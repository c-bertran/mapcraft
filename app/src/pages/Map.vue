<template>
 <main class="world-picker">
  <div class="world-picker-inner">
   <h1>{{ $t('pages.mapSelect.title') }}</h1>
   <p class="description">{{ $t('pages.mapSelect.description') }}</p>
   <div class="directory">
    <div class="directory-path"><span>{{ $t('pages.mapSelect.gameDirectory') }}</span><code :title="store.directory.game">{{ store.directory.game }}</code></div>
    <McButton icon="folder_open" :label="$t('pages.mapSelect.changeDirectory')" :disabled="opening" @click="chooseDirectory" />
   </div>
   <div class="toolbar">
    <label class="search"><span>{{ $t('pages.mapSelect.search') }}</span><input v-model="search" type="search" :placeholder="$t('pages.mapSelect.searchPlaceholder')" /></label>
    <McButton icon="refresh" :label="$t('pages.mapSelect.refresh')" :loading="loading" :disabled="opening" @click="reloadSearch" />
   </div>
   <McCallout v-if="error" variant="danger">{{ error }}</McCallout>
   <p v-if="loading && !maps.length" class="empty" role="status">{{ $t('pages.mapSelect.loading') }}</p>
   <p v-else-if="!error && !filteredMaps.length" class="empty">{{ $t(maps.length ? 'pages.mapSelect.noResults' : 'pages.mapSelect.noWorlds') }}</p>
   <div v-if="filteredMaps.length" class="world-grid">
    <button v-for="map in filteredMaps" :key="map.path" type="button" class="world-card" :disabled="opening" :aria-label="$t('pages.mapSelect.openWorld', { name: map.name })" @click="openMap(map)">
     <img :src="map.icon || defaultIcon" alt="" @error="fallbackIcon" /><span>{{ map.name }}</span>
    </button>
   </div>
  </div>
  <div v-if="opening && !asking" class="opening-overlay" role="status" aria-live="polite" aria-atomic="true">
   <div class="opening-card">
    <div class="spinner" aria-hidden="true"></div>
    <h2>{{ $t('pages.mapSelect.openingTitle', { name: openingName }) }}</h2>
    <p>{{ $t('pages.mapSelect.stages.' + openingStage) }}</p>
   </div>
  </div>
  <McDialog :open="asking" :title="$t('components.options.minecraftUser.askTitle')" :description="$t('components.options.minecraftUser.ask')">
   <McInput v-model="enteredName" :label="$t('components.options.minecraftUser.title')" />
   <template #footer>
    <McButton :label="$t('components.options.minecraftUser.noFilter')" @click="finishUsername(false)" />
    <McButton :label="$t('components.options.minecraftUser.filter')" variant="primary" :disabled="!enteredName.trim()" @click="finishUsername(true)" />
   </template>
  </McDialog>
 </main>
</template>
<script lang="ts">
import { computed, defineComponent, nextTick, onBeforeMount, ref, watch } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { exists } from '@tauri-apps/plugin-fs';
import { useI18n } from 'vue-i18n';
import { McButton, McCallout, McDialog, McInput } from '@/app/ui';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';
import router from '@/router/index';
import { userStore } from '@/store/user';
import { listWorlds, installWorld, type InstallWorldStage } from '@/app/world';
import { loadMapData } from '@/app/mapData';
import type { MapItem } from '@/app/core/maps';
import { LATEST_VERSION } from '@/app/core/versions';

let askedUsername = false; // once per app session

export default defineComponent({
	components: { McButton, McCallout, McDialog, McInput },
	setup() {
		const store = globalStore(), storeMap = mapStore(), storeUser = userStore();
		const { t } = useI18n();
		const defaultIcon = '/imgs/app/default_logo.png';
		const fallbackIcon = (event: Event) => {
			const image = event.target as HTMLImageElement;
			image.onerror = null;
			image.src = defaultIcon;
		};
		const asking = ref(false), enteredName = ref('');
		let resolveUsername: (() => void) | undefined;
		const askUsername = () => {
			if (askedUsername || storeUser.minecraftUsername?.trim()) return Promise.resolve();
			askedUsername = true; asking.value = true;
			return new Promise<void>((resolve) => { resolveUsername = resolve; });
		};
		const finishUsername = (accept: boolean) => {
			if (accept) storeUser.minecraftUsername = enteredName.value.trim();
			asking.value = false; resolveUsername?.(); resolveUsername = undefined;
		};
		const maps = ref<MapItem[]>([]), error = ref(''), loading = ref(false), opening = ref(false);
		const openingName = ref('');
		const openingStage = ref<InstallWorldStage | 'loadingEditor' | 'openingEditor'>('checking');
		const reportStage = async (stage: InstallWorldStage | 'loadingEditor' | 'openingEditor') => {
			openingStage.value = stage;
			await nextTick();
			// Let the browser paint before synchronous pack generation begins.
			await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
		};
		const search = ref('');
		const filteredMaps = computed(() => {
			const query = search.value.trim().toLocaleLowerCase();
			return maps.value.filter((map) => map.name.toLocaleLowerCase().includes(query));
		});
		let requestId = 0;
		const reloadSearch = async () => {
			if (opening.value) return;
			const request = ++requestId;
			loading.value = true;
			try {
				const worlds = await listWorlds(store.directory.save);
				if (request === requestId) { maps.value = worlds; error.value = ''; }
			} catch (cause) {
				if (request === requestId) { maps.value = []; error.value = String(cause); }
			} finally { if (request === requestId) loading.value = false; }
		};
		const chooseDirectory = async () => {
			try {
				const chosen = await invoke<string | null>('choose_game_directory');
				if (typeof chosen !== 'string') return;
				const game = chosen.replace(/[\\/]+$/, '');
				if (!(await exists(`${game}/saves`))) { error.value = t('pages.mapSelect.invalidDirectory'); return; }
				if (store.directory.game === chosen) await reloadSearch();
				else store.directory.game = chosen;
			} catch (cause) { error.value = String(cause); }
		};
		const openMap = async (map: MapItem) => {
			if (opening.value) return;
			openingName.value = map.name;
			openingStage.value = 'checking';
			opening.value = true;
			error.value = '';
			try {
				await installWorld(map.path, false, reportStage);
				await reportStage('loadingEditor');
				const data = await loadMapData(map.path);
				storeMap.setIcon(map.icon || '/imgs/app/default_logo.png');
				storeMap.setPath(map.path);
				storeMap.setName(data.info?.name || map.name);
				storeMap.setMinecraftVersion(data.info?.minecraftVersion ?? LATEST_VERSION);
				storeMap.setMapPath(store.directory.save, store.directory.resource, map.name);
				await askUsername();
				await reportStage('openingEditor');
				await router.push('/');
			} catch (cause) { error.value = String(cause); }
			finally { opening.value = false; }
		};
		onBeforeMount(() => { void reloadSearch(); });
		watch(() => store.directory.save, reloadSearch);
		return { store, maps, filteredMaps, search, error, loading, opening, openingName, openingStage, reloadSearch, chooseDirectory, openMap, asking, enteredName, finishUsername, defaultIcon, fallbackIcon };
	}
});
</script>

<style scoped>
.world-picker { box-sizing: border-box; height: 100%; overflow: auto; padding: 32px; }
.world-picker-inner { max-width: 960px; margin: 0 auto; }
h1 { margin: 0; font-size: 24px; font-weight: 600; }
.description { color: var(--text-muted); margin: 6px 0 24px; }
.directory, .toolbar { display: flex; align-items: end; gap: 12px; margin-bottom: 20px; }
.directory { justify-content: space-between; padding: 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-panel); }
.directory-path { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.directory-path span, .search span { color: var(--text-muted); font-size: 12px; }
.directory-path code { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.toolbar .search { flex: 1; display: flex; flex-direction: column; gap: 5px; }
.search input { box-sizing: border-box; width: 100%; min-width: 0; height: 32px; padding: 0 10px; border: 1px solid var(--border); border-radius: 4px; color: var(--text); background: var(--bg-input); }
.world-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.world-card { display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 0; padding: 16px; border: 1px solid var(--border); border-radius: 6px; color: var(--text); background: var(--bg-panel); cursor: pointer; }
.world-card:hover { border-color: var(--accent); background: var(--bg-hover); }
.world-card:disabled { opacity: .6; cursor: wait; }
.world-card img { width: 75px; height: 75px; object-fit: cover; image-rendering: pixelated; }
.world-card span { max-width: 100%; overflow-wrap: anywhere; text-align: center; }
.empty { padding: 30px 0; text-align: center; color: var(--text-muted); }
.opening-overlay { position: fixed; inset: var(--titlebar-height) 0 0; z-index: 100; display: grid; place-items: center; padding: 24px; background: color-mix(in srgb, var(--bg-app) 80%, transparent); }
.opening-card { width: min(100%, 420px); box-sizing: border-box; padding: 28px; text-align: center; color: var(--text); background: var(--bg-panel); border: 1px solid var(--border); border-radius: 8px; box-shadow: var(--shadow-pop); }
.opening-card h2 { font-size: 18px; margin: 16px 0 8px; overflow-wrap: anywhere; }
.opening-card p { color: var(--text-muted); margin: 0; }
.spinner { width: 32px; height: 32px; margin: auto; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2s; } }
@media (max-width: 520px) { .world-picker { padding: 16px; } .directory { align-items: stretch; flex-direction: column; } }
</style>
