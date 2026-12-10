<template>
	<div class="home">
		<mc-empty v-if="!map.info.path" icon="map" :title="$t('pages.main.home.noMap')">
			<template #action>
				<mc-button variant="primary" icon="folder_open" :label="$t('pages.main.home.openMap')" @click="router.push('/map')" />
			</template>
		</mc-empty>
		<template v-else>
			<header class="hero">
				<img v-if="map.info.icon" class="icon" :src="map.info.icon" alt="">
				<div>
					<h1>{{ map.info.name }}</h1>
					<small>Minecraft {{ map.minecraftVersion }}</small>
				</div>
			</header>
			<ul class="status">
				<li>{{ bridge }}</li>
				<li>{{ saved }}</li>
				<li v-if="pending" class="warn">{{ pending }}</li>
			</ul>
			<div class="cards">
				<section v-for="b in builtins" :key="b.path" class="card">
					<div class="top">
						<mc-icon :name="b.icon" />
						<b>{{ $capitalize($t(`builtin.${b.path}.menu.name`)) }}</b>
					</div>
					<span v-if="count(b.path) !== undefined" class="n">{{ $t('pages.main.home.count', { n: count(b.path) }, count(b.path)!) }}</span>
					<mc-button class="open" icon="arrow_forward" :label="$t('pages.main.home.open')" @click="go({ name: b.name, path: b.path })" />
				</section>
			</div>
		</template>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McEmpty, McIcon } from '@/app/ui';
import { logWatched } from '@/app/shellWatch';
import { loadMapData } from '@/app/mapData';
import type { MapData } from '@/app/core/mapFile';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';
import { userStore } from '@/store/user';
import { builtinList as builtins } from '@/builtin/front';
import router from '@/router/index';

const { t } = useI18n();
const global = globalStore();
const map = mapStore();
const data = ref<MapData>();
// shortcut: loaded once per visit, no refresh while the page stays open.
watchEffect(() => {
	if (map.info.path) loadMapData(map.info.path).then((d) => { data.value = d; }).catch(console.error);
});
// Sections are named after the editor path plus "s" (trigger -> zones, the one exception); sounds count their events; utility has none.
const count = (p: string): number | undefined => {
	if (p === 'sound') return data.value?.sounds.events.length;
	const s = (data.value as Record<string, unknown> | undefined)?.[p === 'trigger' ? 'zones' : `${p}s`];
	return Array.isArray(s) ? s.length : undefined;
};

const go = (d: { name: string, path: string }) => {
	global.plugin = d;
	console.info(`[PLUGIN] ${d.name} is selected`);
	void router.push({ path: `/${d.path}` });
};

const player = computed(() => userStore().minecraftUsername?.trim());
const now = ref(Date.now());
const timer = setInterval(() => { now.value = Date.now(); }, 1000);
onBeforeUnmount(() => clearInterval(timer));
const ago = computed(() => Math.max(0, Math.round((now.value - global.lastSave) / 1000)));

const bridge = computed(() => logWatched.value
	? t(player.value ? 'pages.main.home.bridgeOnPlayer' : 'pages.main.home.bridgeOn', { player: player.value })
	: t('pages.main.home.bridgeOff'));
const saved = computed(() => global.lastSave ? t('pages.main.home.saved', { s: ago.value }) : t('pages.main.home.neverSaved'));
const pending = computed(() => global.unsynced > 0 && global.lastSave > global.lastReload
	? t('pages.main.home.pending', { n: global.unsynced }, global.unsynced)
	: '');
</script>

<style scoped>
.home { padding: 24px; display: flex; flex-direction: column; gap: 16px; overflow: auto; height: 100%; }
.hero { display: flex; align-items: center; gap: 16px; }
.hero .icon { width: 64px; height: 64px; border-radius: var(--radius, 6px); image-rendering: pixelated; }
.hero h1 { margin: 0; font: 600 var(--fs-hero)/1.2 var(--font-ui); letter-spacing: -.01em; }
.hero small, .status { color: var(--text-muted); font-size: var(--fs-sm); }
.status { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 2px; }
.status .warn { color: var(--warning); }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.card { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius, 6px); background: var(--bg-app); }
.top { display: flex; align-items: center; gap: 8px; }
.n { color: var(--text-muted); font-size: var(--fs-sm); }
.open { align-self: flex-start; margin-top: auto; }
</style>
