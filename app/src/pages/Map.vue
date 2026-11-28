<template>
 <main class="p-4">
  <McCallout v-if="error" variant="danger">{{ error }}</McCallout>
  <div class="row justify-center p-4"><McButton icon="refresh" label="Refresh worlds" :loading="loading" :disabled="opening" @click="reloadSearch" /></div>
  <div v-if="!loading && !maps.length && !error" class="text-center">No Minecraft worlds found. Choose your saves folder in Options.</div>
  <div class="row justify-center gap-4">
   <McButton v-for="map in maps" :key="map.path" class="column p-4" :disabled="opening" :aria-label="'Open ' + map.name" @click="openMap(map)">
    <div class="column items-center gap-2"><img :src="map.icon || '/imgs/app/default_logo.png'" alt="" width="75" height="75" /><span>{{ map.name }}</span></div>
   </McButton>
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
import { defineComponent, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { McButton, McCallout, McDialog, McInput } from '@/app/ui';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';
import router from '@/router/index';
import { userStore } from '@/store/user';
import { listWorlds, installWorld } from '@/app/world';
import { loadMapData } from '@/app/mapData';
import type { MapItem } from '@/app/core/maps';
import registries from '@/app/core/data/registries.json';

let askedUsername = false; // once per app session

export default defineComponent({
	components: { McButton, McCallout, McDialog, McInput },
	setup() {
		const store = globalStore(), storeMap = mapStore(), storeUser = userStore();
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
		let interval: ReturnType<typeof setInterval> | undefined;
		const reloadSearch = async () => {
			if (loading.value || opening.value) return;
			loading.value = true;
			try { maps.value = await listWorlds(store.directory.save); error.value = ''; }
			catch (cause) { error.value = String(cause); }
			finally { loading.value = false; }
		};
		const openMap = async (map: MapItem) => {
			if (opening.value) return;
			opening.value = true;
			try {
				await installWorld(map.path);
				const data = await loadMapData(map.path);
				storeMap.setIcon(map.icon || '/imgs/app/default_logo.png');
				storeMap.setPath(map.path);
				storeMap.setName(data.info?.name || map.name);
				storeMap.setMinecraftVersion(registries.version);
				storeMap.setMapPath(store.directory.save, store.directory.resource, map.name);
				await askUsername();
				await router.push('/');
			} catch (cause) { error.value = String(cause); }
			finally { opening.value = false; }
		};
		onBeforeMount(() => {
			void reloadSearch();
			interval = setInterval(reloadSearch, 5000);
		});
		watch(() => store.directory.save, reloadSearch);
		onBeforeUnmount(() => clearInterval(interval));
		return { maps, error, loading, opening, reloadSearch, openMap, asking, enteredName, finishUsername };
	}
});
</script>
