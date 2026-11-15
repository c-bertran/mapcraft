import * as bridge from '@/bridge';
import { defineStore } from 'pinia';
import { ref } from 'vue';

window.localStorage.setItem('user', `__q_objt|${JSON.stringify(bridge.env.user())}`);

export const userStore = defineStore('user', () => {
	const username = ref<string | null>(bridge.env.user().username);
	const minecraftUsername = ref<string | null>(bridge.env.user().minecraftUsername ?? bridge.env.user().username);
	const offline = ref<boolean>(bridge.env.user().offline);
	const remember = ref<boolean>(bridge.env.user().remember);

	function setUsername(user: string): void {
		username.value = user;
	}

	function setMinecraftUsername(user: string): void {
		minecraftUsername.value = user;
	}

	function setOffline(off: boolean): void {
		offline.value = off;
	}

	function setRemember(rem: boolean): void {
		remember.value = rem;
	}

	return {
		username,
		minecraftUsername,
		offline,
		remember,
		setUsername,
		setMinecraftUsername,
		setOffline,
		setRemember
	};
});