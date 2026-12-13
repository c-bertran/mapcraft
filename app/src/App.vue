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

<script setup lang="ts">
import { onBeforeMount, onBeforeUnmount, provide, ref, shallowRef, watch } from 'vue';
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

const os = env.os;
const toast = useToast();
const { t } = useI18n();
const storeMap = mapStore();
const editorRoute = shallowRef(router.currentRoute.value);
watch(
	router.currentRoute,
	(route) => {
		if (route.path !== '/companion') editorRoute.value = route;
	},
	{ flush: 'sync' },
);

const meta = generateMeta();
document.title = meta.titleTemplate(meta.title);

const build = ref(false);
const buildStatus = ref(0);
const buildPath = ref<string | null>(null);
const buildFiles = ref<[number, number]>([0, 0]);

async function buildStart() {
	if (build.value || !storeMap.info.path) return;
	build.value = true;
	try {
		const directory = await open({ directory: true, recursive: true, title: 'Export map' });
		if (!directory) return;
		buildPath.value = null;
		const output = directory + '/map.zip';
		await exportWorld(storeMap.info.path, output, (step, done = 0, total = 0) => {
			buildStatus.value = step;
			buildFiles.value = [done, total];
		});
		buildPath.value = output;
		buildStatus.value = 4;
		toast.info(t('components.options.build.4'), {
			action: {
				label: t('components.options.build.download'),
				run: () => {
					void revealItemInDir(output).catch((e) => toast.error(String(e)));
				},
			},
		});
	} catch (error) {
		buildStatus.value = 0;
		toast.error(String(error));
	} finally {
		build.value = false;
	}
}

provide('build', { build, buildStatus, buildFiles, buildPath, buildStart });

let stopWatch = () => {};
let unsubscribe = () => {};
let interval: ReturnType<typeof setInterval>;
let logWarning: number | undefined;
let devInstall = false;
let devAgain = false;

function reinstallDevPacks() {
	if (devInstall) {
		devAgain = true;
		return;
	}
	if (!storeMap.info.path) return;
	devInstall = true;
	void installWorld(storeMap.info.path, true)
		.then(() => toast.info(t('components.options.build.reinstall.done')))
		.catch((e) => toast.error(String(e)))
		.finally(() => {
			devInstall = false;
			if (!devAgain) return;
			devAgain = false;
			reinstallDevPacks();
		});
}

function routeCommand(command: Parameters<typeof dispatchShellCommand>[0]) {
	if (router.currentRoute.value.path === '/companion') return;
	if (!storeMap.info.path) {
		console.info('[shellWatch] command ignored: no map is open');
		return;
	}
	const builtin = getBuiltin(command.plugin);
	if (!builtin) {
		console.info(`[shellWatch] command ignored: no builtin "${command.plugin}"`);
		return;
	}
	const target = path(builtin);
	console.info(`[shellWatch] routing ${command.plugin} to ${target}`);
	if (router.currentRoute.value.path !== target) {
		void router
			.push(target)
			.then(() => dispatchShellCommand(command))
			.catch(console.error);
	}
}

function checkLog() {
	if (!logWatched.value && logWarning === undefined) {
		logWarning = toast.error(t('app.logError'));
	} else if (logWatched.value && logWarning !== undefined) {
		toast.dismiss(logWarning);
		logWarning = undefined;
	}
}

onBeforeMount(() => {
	void router.push('/map');
	stopWatch = startLogWatch();
	import.meta.hot?.on('mapcraft:packs', reinstallDevPacks);
	unsubscribe = onShellCommand(routeCommand);
	if ('__TAURI_INTERNALS__' in window) interval = setInterval(checkLog, 2500);
});

onBeforeUnmount(() => {
	clearInterval(interval);
	stopWatch();
	unsubscribe();
	if (logWarning !== undefined) toast.dismiss(logWarning);
});
</script>
