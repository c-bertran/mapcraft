<template><McSplitter direction="horizontal" class="main"><McSplitterPanel :default-size="25" :min-size="15">
<div class="row no-wrap justify-around m-4"><McButton variant="secondary" icon="save" aria-label="Save" @click="save(false)" /><McButton variant="primary" :label="$capitalize($t('builtin.music.create.button'))" @click="createDialog = true" /></div><hr /><list-vue :list="soundList" @select="selectMusic" />
</McSplitterPanel><McSplitterHandle /><McSplitterPanel :default-size="75" :min-size="65"><div v-if="selectedSoundKey" class="p-2">
<div role="tablist" class="row"><McButton :variant="tab === 'general' ? 'primary' : 'ghost'" :label="$capitalize($t('builtin.music.general.title'))" @click="tab = 'general'" /><McButton :variant="tab === 'sounds' ? 'primary' : 'ghost'" :label="$capitalize($t('builtin.music.sounds.title'))" @click="tab = 'sounds'" /></div>
<general-vue v-if="tab === 'general'" :sound="soundList[selectedSoundKey]" @change-name="changeMusicName" @delete-music="deleteMusic" />
<div v-else><McButton class="add" variant="secondary" icon="add" :aria-label="$t('builtin.music.sounds.add')" @click="addSound" /><McSection v-for="(sound, key) in soundList[selectedSoundKey].sounds" :key="key" :title="sound.name || '-'">
<sound-vue :map-dir="mapDir" :id="soundList[selectedSoundKey].id" :category="soundList[selectedSoundKey].category" :index="key" :selected-sound="selectedSoundKey" :sound="sound" @change-audio="(d: string) => changeAudio(key, d)" @delete-sound="() => deleteSound(key)" @set-stream="() => sound.stream = true" @set-duration="(d: number) => { const m = soundList[selectedSoundKey!]; m.duration = Math.max(m.duration ?? 0, d); }" />
</McSection></div></div></McSplitterPanel></McSplitter><create-vue :existing="soundList" :dialog="createDialog" @create="createNewMusic" @close="createDialog = false" /></template>
<script lang="ts">
import { defineComponent, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { mapStore } from '@/store/map';
import { capitalize } from '@/app/plugins/app';
import { useToast, McSplitter, McSplitterPanel, McSplitterHandle, McButton, McSection } from '@/app/ui';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore } from '@/app/history';
import type { MapData } from '@/app/core/mapFile';
import { category, sound, sounds } from './interface';
import { removeMusicDir, renameMusicDir } from './lib/files';

import createVue from './components/create.vue';
import generalVue from './components/general.vue';
import listVue from './components/list.vue';
import soundVue from './components/sound.vue';

const validName = /^[a-z0-9._-]+$/;

export default defineComponent({
	name: 'Music',
	components: {
		McSplitter, McSplitterPanel, McSplitterHandle, McButton, McSection, createVue,
		generalVue,
		listVue,
		soundVue
	},
	setup () {
		const toast = useToast();
		const { t } = useI18n();
		const store = mapStore();
		const route = useRoute();
		const category: category[] = ['none', 'ambient', 'block', 'hostile', 'master', 'music', 'neutral', 'player', 'record', 'voice', 'weather'];
		let autosaveInterval: ReturnType<typeof setInterval>;
		let data: MapData | null = null;

		const mapDir = ref<string>('');
		const splitter = ref<number>(25);
		const tab = ref<'general' | 'sounds'>('general');
		const createDialog = ref<boolean>(false);
		const soundList = ref<Record<string, sound>>({});
		const selectedSoundKey = ref<string | null>(null);

		//#region Music
		const createNewMusic = (d: Omit<sound, 'id'>) => {
			const id = Math.max(0, ...Object.values(soundList.value).map((e) => e.id)) + 1;
			selectedSoundKey.value = d.name;
			soundList.value[d.name] = { ...d, id };
			createDialog.value = false;
		};

		const selectMusic = (key: string) => {
			selectedSoundKey.value = key;
			soundList.value[key].sounds = soundList.value[key].sounds?.map((e) => ({
				attenuation_distance: e.attenuation_distance ?? 16,
				name: e.name,
				pitch: e.pitch ?? 1,
				preload: e.preload,
				stream: e.stream,
				type: e.type ?? 'file',
				volume: e.volume ?? 1,
				weight: e.weight ?? 1
			})) ?? [];
		};

		// general.vue already wrote newName into soundList[oldName].name through v-model
		const changeMusicName = async (newName: string, oldName: string) => {
			const entry = soundList.value[oldName];
			if (!entry || newName === oldName)
				return;
			if (!validName.test(newName) || soundList.value[newName]) {
				entry.name = oldName;
				return;
			}
			try {
				await renameMusicDir(mapDir.value, oldName, newName);
			} catch (e) {
				console.error(e);
				entry.name = oldName;
				return;
			}
			entry.sounds = entry.sounds.map((e) => ({ ...e, name: e.name.replace(`mapcraft:${oldName}/`, `mapcraft:${newName}/`) }));
			delete soundList.value[oldName];
			soundList.value[newName] = entry;
			selectedSoundKey.value = newName;
		};

		const deleteMusic = () => {
			if (selectedSoundKey.value) {
				const name = soundList.value[selectedSoundKey.value].name;
				removeMusicDir(mapDir.value, name)
					.then(() => {
						if (selectedSoundKey.value)
							delete soundList.value[selectedSoundKey.value];
						selectedSoundKey.value = null;
					})
					.catch((e) => console.error(e));
			}
		};
		//#endregion Music

		//#region Sound
		const addSound = () => {
			if (selectedSoundKey.value) {
				soundList.value[selectedSoundKey.value].sounds.push({
					attenuation_distance: 16,
					name: '',
					pitch: 1,
					preload: undefined,
					stream: undefined,
					type: 'file',
					volume: 1,
					weight: 1
				} as sounds);
			}
		};

		const changeAudio = (key: number, d: string) => {
			if (selectedSoundKey.value)
				soundList.value[selectedSoundKey.value].sounds[key].name = d;
		};

		const deleteSound = (key: number) => {
			if (selectedSoundKey.value)
				soundList.value[selectedSoundKey.value].sounds.splice(key, 1);
		};
		//#endregion Sound

		//#region Save
		// Defaults are dropped so the map file only keeps what the user changed.
		const save = async (autosave: boolean) => {
			if (!data)
				return;
			try {
				data.music = Object.values(soundList.value).map((m) => ({
					id: m.id,
					name: m.name,
					category: m.category,
					replace: m.replace || undefined,
					subtitle: m.subtitle || undefined,
					sounds: m.sounds.filter((e) => e.name).map((e) => ({
						name: e.name,
						type: e.type === 'event' ? 'event' as const : undefined,
						attenuation_distance: e.attenuation_distance === 16 ? undefined : e.attenuation_distance || undefined,
						pitch: e.pitch === 1 ? undefined : e.pitch || undefined,
						preload: e.preload || undefined,
						stream: e.stream || undefined,
						volume: e.volume === 1 ? undefined : e.volume || undefined,
						weight: e.weight === 1 ? undefined : e.weight || undefined
					}))
				}));
				await saveMapData(mapDir.value, data);
			} catch (e) {
				console.error(e);
				toast.error(autosave
					? capitalize(t('builtin.music.autosave.fail'))
					: capitalize(t('builtin.music.save.fail')));
			}
		};
		//#endregion Save

		// ?id=<n> (palette, clicked label): select that music once the list is loaded
		let ready = Promise.resolve();
		const selectFromQuery = async () => {
			await ready;
			const m = Object.values(soundList.value).find((e) => String(e.id) === route.query.id);
			if (m) selectMusic(m.name);
		};
		watch(() => route.query.id, selectFromQuery);

		let offRestore = () => {};
		onBeforeMount(() => {
			mapDir.value = store.getMapPath().datapack.base.replace(/[\/]datapacks[\/]mapcraft-data.*$/, '');
			const load = () => loadMapData(mapDir.value).then((d) => {
				data = d;
				soundList.value = Object.fromEntries(d.music.map((m) => [m.name, { ...m, sounds: [...m.sounds] } as sound]));
				if (selectedSoundKey.value && !soundList.value[selectedSoundKey.value]) selectedSoundKey.value = null;
			});
			ready = load();
			offRestore = onRestore(() => { ready = load(); }); // undo/redo rewrote the file
			void selectFromQuery();
			autosaveInterval = setInterval(() => save(true), 300000 /* 5min */);
		});

		onBeforeUnmount(() => {
			offRestore();
			clearInterval(autosaveInterval);
			save(true);
		});

		return {
			mapDir,
			splitter,
			category,
			tab,
			createDialog,
			soundList,
			selectedSoundKey,

			createNewMusic,
			selectMusic,
			changeMusicName,
			deleteMusic,

			addSound,
			changeAudio,
			deleteSound,

			save
		};
	}
});
</script>

<style scoped>
.main {
	height: 100%;
}
.add {
	width: 100%;
}
</style>
