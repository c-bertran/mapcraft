<template>
  <McButton label="Check for updates" :loading="busy" @click="checkUpdate" />
  <McDialog :open="visible" :title="'Mapcraft update ' + (update?.version ?? '')" @update:open="onOpen">
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else style="white-space: pre-wrap">{{ update?.body ?? 'You are up to date.' }}</p>
    <template #footer>
      <McButton label="Close" :disabled="busy" @click="visible = false" />
      <McButton v-if="update" label="Install and restart" variant="primary" :loading="busy" @click="install" />
    </template>
  </McDialog>
</template>

<script setup lang="ts">
import { McButton, McDialog } from '@/app/ui';
import { ref, shallowRef } from 'vue';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

const update = shallowRef<Update | null>(null);
const visible = ref(false);
const busy = ref(false);
const error = ref('');

function onOpen(open: boolean) {
  if (!busy.value) visible.value = open;
}

async function checkUpdate() {
  busy.value = true;
  error.value = '';
  try {
    update.value = await check();
  } catch (cause) {
    error.value = String(cause);
  } finally {
    busy.value = false;
    visible.value = true;
  }
}

async function install() {
  if (!update.value) return;
  busy.value = true;
  error.value = '';
  try {
    await update.value.downloadAndInstall();
    await relaunch();
  } catch (cause) {
    error.value = String(cause);
  } finally {
    busy.value = false;
  }
}
</script>
