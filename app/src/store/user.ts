import type { userStorage } from '@/types';
import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

// Local-only profile (accounts are dropped, D4); Quasar LocalStorage format '__q_objt|{json}'.
let stored: Partial<userStorage> = {};
try { stored = JSON.parse(window.localStorage.getItem('user')?.split('|').slice(1).join('|') ?? '{}') ?? {}; }
catch { /* An invalid local profile must not prevent opening maps. */ }

export const userStore = defineStore('user', () => {
	// No default name: an empty Minecraft username means "detect every player's commands"
	const username = ref<string | null>(typeof stored.username === 'string' ? stored.username : null);
	const minecraftUsername = ref<string | null>(typeof stored.minecraftUsername === 'string' ? stored.minecraftUsername : username.value);
	const offline = ref<boolean>(stored.offline ?? false);
	const remember = ref<boolean>(stored.remember ?? false);

	watch(minecraftUsername, (value) => {
  username.value = value;
  window.localStorage.setItem('user', '__q_objt|' + JSON.stringify({ username: value, minecraftUsername: value }));
 });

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