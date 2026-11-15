import * as bridge from '@/bridge';
import { defineStore } from 'pinia';
import { ref, reactive, watch } from 'vue';

window.localStorage.setItem('darkMode', `__q_bool|${Number(bridge.env.darkMode())}`);
window.localStorage.setItem('lang', `__q_strn|${bridge.env.lang()}`);

export const globalStore = defineStore('global', () => {
	const directory = reactive({
		app: bridge.env.directory.app,
		appData: bridge.env.directory.appData,
		game: bridge.env.directory.game,
		log: bridge.env.directory.log,
		save: bridge.env.directory.save,
		resource: bridge.env.directory.resource,
		temp: bridge.env.directory.temp
	});
	const darkMode = ref<boolean>(bridge.env.darkMode());
	const lang = ref<string>(bridge.env.lang());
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
