<template>
	<q-btn label="Check for updates" :loading="busy" @click="checkUpdate" />
	<q-dialog v-model="visible" :persistent="busy">
		<q-card style="min-width: 320px; max-width: 80vw">
			<q-card-section class="text-h6">Mapcraft update {{ update?.version }}</q-card-section>
			<q-card-section v-if="error" role="alert">{{ error }}</q-card-section>
			<q-card-section v-else style="white-space: pre-wrap">{{ update?.body ?? 'You are up to date.' }}</q-card-section>
			<q-card-actions align="right">
				<q-btn v-close-popup label="Close" :disable="busy" />
				<q-btn v-if="update" label="Install and restart" color="positive" :loading="busy" @click="install" />
			</q-card-actions>
		</q-card>
	</q-dialog>
</template>

<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
const update = shallowRef<Update | null>(null);
const visible = ref(false);
const busy = ref(false);
const error = ref('');
async function checkUpdate() {
	busy.value = true;
	error.value = '';
	try { update.value = await check(); }
	catch (cause) { error.value = String(cause); }
	finally { busy.value = false; visible.value = true; }
}
async function install() {
	if (!update.value) return;
	busy.value = true;
	error.value = '';
	try { await update.value.downloadAndInstall(); await relaunch(); }
	catch (cause) { error.value = String(cause); }
	finally { busy.value = false; }
}
</script>
