import * as bridge from '@/bridge';
import { defineStore } from 'pinia';
import { ref, reactive, watch } from 'vue';

// Quasar LocalStorage format: '__q_bool|1', '__q_strn|fr-FR'
const stored = (key: string): string | undefined => window.localStorage.getItem(key)?.split('|')[1];

export const globalStore = defineStore('global', () => {
	const directory = reactive({
		app: bridge.env.app,
		appData: bridge.env.appData,
		game: bridge.env.game,
		log: bridge.env.log,
		save: bridge.env.save,
		resource: bridge.env.resource,
		temp: bridge.env.temp
	});
	const darkMode = ref<boolean>(stored('darkMode') === '1');
	const lang = ref<string>(stored('lang') ?? 'en-US');
	const plugin = ref<{ name: string, path: string } | null>(null);
	
	function setLang(val: string) {
		lang.value = val;
	};

	function setDarkMode(val: boolean) {
		darkMode.value = val;
	}

	watch(() => directory.game, () => {
		directory.save = bridge.mapcraft.module.path.resolve(directory.game, 'saves');
		directory.resource = bridge.mapcraft.module.path.resolve(directory.game, 'resourcepacks');
	});

	watch(directory, () => {
		bridge.mapcraft.updateConfig({
			game: directory.game,
			temp: directory.temp,
			resource_game: directory.resource,
			save_game: directory.save
		});
	});

	return {
		directory,
		darkMode,
		lang,
		plugin,
	
		setLang,
		setDarkMode,
	};
});
