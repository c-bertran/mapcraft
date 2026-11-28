import { env, saveDirectories } from '../env';
import { defineStore } from 'pinia';
import { ref, reactive, watch } from 'vue';

// Quasar LocalStorage format: '__q_bool|1', '__q_strn|fr-FR'
const stored = (key: string): string | undefined => window.localStorage.getItem(key)?.split('|')[1];

export const globalStore = defineStore('global', () => {
	const directory = reactive({
		app: env.app,
		appData: env.appData,
		game: env.game,
		log: env.log,
		save: env.save,
		resource: env.resource,
		temp: env.temp
	});
	const darkMode = ref<boolean>(stored('darkMode') === '1');
	const lang = ref<string>(stored('lang') ?? 'en-US');
	const plugin = ref<{ name: string, path: string } | null>(null);
		const lastReload = ref(0); // ms: last editor pack (re)load seen in the game log
		const lastSave = ref(0); // ms: last time the app saved changes to the pack
	
	function setLang(val: string) {
		lang.value = val;
	};

	function setDarkMode(val: boolean) {
		darkMode.value = val;
	}

	watch(() => directory.game, () => {
		directory.save = `${directory.game}/saves`;
		directory.resource = `${directory.game}/resourcepacks`;
	}, { flush: 'sync' });

	watch(directory, () => {
		Object.assign(env, directory);
		saveDirectories();
	}, { flush: 'sync' });

	return {
		directory,
		darkMode,
		lang,
		plugin,
		lastReload,
		lastSave,
	
		setLang,
		setDarkMode,
	};
});
