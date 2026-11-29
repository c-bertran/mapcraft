<template>
	<div class="titlebar" data-tauri-drag-region>
		<bar-mac v-if="os === 'macos'" />
		<bar-windows v-else />
	</div>
	<div class="titlebar-page">
		<div v-show="$route.path !== '/companion'" style="height: 100%">
			<router-view :route="editorRoute" />
		</div>
		<router-view v-if="$route.path === '/companion'" />
	</div>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, onBeforeUnmount, provide, ref, shallowRef, watch } from 'vue';
import { useToast } from '@/app/ui';
import { useI18n } from 'vue-i18n';
import { open } from '@tauri-apps/plugin-dialog';
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import router from '@/router/index';
import path from '@/router/path';
import { generateMeta } from '@/meta';
import { getBuiltin } from '@/builtin/front';
import { mapStore } from '@/store/map';
import { env } from './env';
import { exportWorld, installWorld } from './world';
import { onShellCommand, dispatchShellCommand, startLogWatch, logWatched } from './shellWatch';
import BarWindows from '@/components/bar/windows.vue';
import BarMac from '@/components/bar/mac.vue';

export default defineComponent({
 name: 'App',
 components: { BarWindows, BarMac },
 setup () {
  const toast = useToast();
  const { t } = useI18n();
  const storeMap = mapStore();
  // Freeze the editor route while the companion is visible so its shell listeners stay mounted.
  const editorRoute = shallowRef(router.currentRoute.value);
  watch(router.currentRoute, (route) => {
   if (route.path !== '/companion') editorRoute.value = route;
  }, { flush: 'sync' });
  const meta = generateMeta();
  document.title = meta.titleTemplate(meta.title);
  const build = ref(false);
  const buildStatus = ref(0);
  const buildPath = ref<string | null>(null);
  const buildStart = async () => {
   if (build.value || !storeMap.info.path) return;
   build.value = true;
   try {
    const directory = await open({ directory: true, recursive: true, title: 'Export map' });
    if (!directory) return;
    buildStatus.value = 1;
    buildPath.value = null;
    const output = directory + '/map.zip';
    await exportWorld(storeMap.info.path, output);
    buildPath.value = output;
    buildStatus.value = 8;
    toast.info(t('components.options.build.8'), { action: { label: t('components.options.build.download'), run: () => { void revealItemInDir(output).catch((e) => toast.error(String(e))); } } });
   } catch (error) {
    buildStatus.value = 0;
    toast.error(String(error));
   } finally { build.value = false; }
  };
  provide('build', { build, buildStatus, buildPath, buildStart });
  let stopWatch = () => {};
  let unsubscribe = () => {};
  let interval: ReturnType<typeof setInterval>;
  let logWarning: number | undefined;
  // pnpm dev:app: a pack folder of the repo changed (vite.config devPacks), reinstall Mapcraft's packs in the open map; one at a time
  let devInstall = false, devAgain = false;
  const reinstallDevPacks = () => {
   if (devInstall) { devAgain = true; return; }
   if (!storeMap.info.path) return;
   devInstall = true;
   void installWorld(storeMap.info.path, true)
    .then(() => { toast.info(t('components.options.build.reinstall.done')); })
    .catch((e) => { toast.error(String(e)); })
    .finally(() => { devInstall = false; if (devAgain) { devAgain = false; reinstallDevPacks(); } });
  };
  onBeforeMount(() => {
   void router.push('/map');
   stopWatch = startLogWatch();
   import.meta.hot?.on('mapcraft:packs', reinstallDevPacks);
   unsubscribe = onShellCommand((command) => {
    // Keep the active editor mounted to handle captures while the companion is visible.
    if (router.currentRoute.value.path === '/companion') return;
    if (!storeMap.info.path) { console.info('[shellWatch] command ignored: no map is open'); return; }
    const builtin = getBuiltin(command.plugin);
    if (!builtin) { console.info(`[shellWatch] command ignored: no builtin "${command.plugin}"`); return; }
    console.info(`[shellWatch] routing ${command.plugin} to ${path(builtin)}`);
    const target = path(builtin);
    if (router.currentRoute.value.path !== target) {
     void router.push(target).then(() => dispatchShellCommand(command)).catch(console.error);
    }
   });
   if ('__TAURI_INTERNALS__' in window) interval = setInterval(() => {
    if (!logWatched.value && logWarning === undefined) logWarning = toast.error(t('app.logError'));
    if (logWatched.value && logWarning !== undefined) { toast.dismiss(logWarning); logWarning = undefined; }
   }, 2500);
  });
  onBeforeUnmount(() => { clearInterval(interval); stopWatch(); unsubscribe(); if (logWarning !== undefined) toast.dismiss(logWarning); });
  return { os: env.os, editorRoute };
 }
});
</script>
