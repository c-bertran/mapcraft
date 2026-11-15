<template>
	<q-page class="q-pa-md">
		<q-banner v-if="error" class="bg-red-8 text-white q-mb-md">{{ error }}</q-banner>
		<div class="row justify-center q-mb-md">
			<q-btn icon="refresh" label="Refresh worlds" :loading="loading" :disable="opening" @click="reloadSearch" />
		</div>
		<div v-if="!loading && !maps.length && !error" class="text-center">No Minecraft worlds found. Choose your saves folder in Options.</div>
		<div class="row justify-center q-gutter-md">
			<q-btn v-for="map in maps" :key="map.path" class="column q-pa-md" outline :disable="opening" :aria-label="'Open ' + map.name" @click="openMap(map)">
				<div class="column items-center q-gutter-sm">
					<img :src="map.icon || '/imgs/app/default_logo.png'" alt="" width="75" height="75" />
					<span>{{ map.name }}</span>
				</div>
			</q-btn>
		</div>
	</q-page>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';
import router from '@/router/index';
import { useI18n } from 'vue-i18n';
import { userStore } from '@/store/user';
import { listWorlds, installWorld } from '@/app/world';
import { loadMapData } from '@/app/mapData';
import type { MapItem } from '@/app/core/maps';
import registries from '@/app/core/data/registries.json';

let askedUsername = false; // once per app session

export default defineComponent({
	setup() {
		const store = globalStore(), storeMap = mapStore(), storeUser = userStore(), quasar = useQuasar(), { t } = useI18n();
		const askUsername = () => {
			if (askedUsername || storeUser.minecraftUsername?.trim()) return;
			askedUsername = true;
			quasar.dialog({
				title: t('components.options.minecraftUser.askTitle'),
				message: t('components.options.minecraftUser.ask'),
				prompt: { model: '', type: 'text', isValid: (v: string) => v.trim().length > 0 },
				ok: { label: t('components.options.minecraftUser.filter') },
				cancel: { label: t('components.options.minecraftUser.noFilter'), flat: true },
				persistent: true
			}).onOk((name: string) => { storeUser.minecraftUsername = name.trim(); });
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
			quasar.loading.show();
			try {
				await installWorld(map.path);
				const data = await loadMapData(map.path);
				storeMap.setIcon(map.icon || '/imgs/app/default_logo.png');
				storeMap.setPath(map.path);
				storeMap.setName(data.info?.name || map.name);
				storeMap.setMinecraftVersion(registries.version);
				storeMap.setMapPath(store.directory.save, store.directory.resource, map.name);
				await router.push('/');
				askUsername();
			} catch (cause) { error.value = String(cause); }
			finally { opening.value = false; quasar.loading.hide(); }
		};
		onBeforeMount(() => {
			void reloadSearch();
			interval = setInterval(reloadSearch, 5000);
		});
		watch(() => store.directory.save, reloadSearch);
		onBeforeUnmount(() => clearInterval(interval));
		return { maps, error, loading, opening, reloadSearch, openMap };
	}
});
</script>
