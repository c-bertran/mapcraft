import { env, saveDirectories } from '../env';
import { defineStore } from 'pinia';
import { ref, reactive, watch } from 'vue';

// Quasar LocalStorage format: '__q_bool|1', '__q_strn|fr-FR'
const stored = (key: string): string | undefined => { const value = window.localStorage.getItem(key); return value?.startsWith('__q_strn|') ? value.slice(9) : value ?? undefined; };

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
	
	const paletteOpen = ref<boolean>(false);

	const lang = ref<string>(stored('lang') ?? 'en-US');
	const plugin = ref<{ name: string, path: string } | null>(null);
	const lastReload = ref(0); // ms: last editor pack (re)load seen in the game log
	const lastSave = ref(0); // ms: last time the app saved changes to the pack
	const unsynced = ref(0); // saves since the last editor pack reload seen in the game
	
	function noteSave() {
		lastSave.value = Date.now();
		unsynced.value++;
	}

	function setLang(val: string) {
		lang.value = val;
	};


	watch(lastReload, () => { unsynced.value = 0; }, { flush: 'sync' });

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
		paletteOpen,
		lang,
		plugin,
		lastReload,
		lastSave,
		unsynced,
	
		setLang,
		noteSave,
	};
});
