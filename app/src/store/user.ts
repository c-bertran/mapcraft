import type { userStorage } from '@/types';
import { defineStore } from 'pinia';
import { ref } from 'vue';

// Local-only profile (accounts are dropped, D4); Quasar LocalStorage format '__q_objt|{json}'.
const stored: Partial<userStorage> = JSON.parse(window.localStorage.getItem('user')?.split('|')[1] ?? '{}');

export const userStore = defineStore('user', () => {
	const username = ref<string | null>(stored.username ?? null);
	const minecraftUsername = ref<string | null>(stored.minecraftUsername ?? stored.username ?? null);
	const offline = ref<boolean>(stored.offline ?? false);
	const remember = ref<boolean>(stored.remember ?? false);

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