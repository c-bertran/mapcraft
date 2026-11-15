<template>
	<div class="titlebar" data-tauri-drag-region>
		<bar-mac v-if="os === 'macos'" />
		<bar-windows v-else />
	</div>
	<div class="titlebar-page">
		<router-view />
	</div>
</template>

<script lang="ts">
import * as bridge from '@/bridge';
import { defineComponent, onBeforeMount, onBeforeUnmount, provide, ref } from 'vue';
import { QSpinnerPuff, useMeta, useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';

import router from '@/router/index';
import path from '@/router/path';
import { generateMeta } from '@/meta';
import { getBuiltin } from '@/builtin/front';
import { mapStore } from '@/store/map';
import { userStore } from '@/store/user';
import type { ipcCommand } from '@/types';
import type { update } from '@/types';
import type { QNotifyUpdateOptions } from 'quasar';

import BarWindows from '@/components/bar/windows.vue';
import BarMac from '@/components/bar/mac.vue';

export default defineComponent({
	name: 'App',
	components: {
		BarWindows,
		BarMac
	},
	setup () {
		const $q = useQuasar();
		const { t } = useI18n();
		const storeMap = mapStore();
		const storeUser = userStore();
		const isBlur = ref<boolean>(false);
		const os = bridge.env.os;
		let interval: NodeJS.Timer, statusInterval: NodeJS.Timer; // eslint-disable-line no-undef
		let notif: any = undefined;

		useMeta(generateMeta());

		const build = ref<boolean>(false);
		const buildStatus = ref<number>(0);
		const buildPath = ref<string | null>(null);
		const buildStart = () => buildMap();
		// eslint-disable-next-line no-undef, no-unused-vars
		let buildNotif: (_props?: QNotifyUpdateOptions | undefined) => void;

		provide('build', { build, buildStatus, buildPath, buildStart });

		const buildMap = () => {
			const ret = () => buildStatus.value > 0
				? buildStatus.value
				: 1;

			if (build.value)
				return;
			build.value = true;
			buildStatus.value = 1;
			buildPath.value = null;
			buildNotif = $q.notify({
				group: false,
				timeout: 0,
				spinner: true,
				color: 'info',
				multiLine: true,
				message: t(`components.options.build.${ret()}`)
			});
			statusInterval = setInterval(() => {
				buildStatus.value = Number(bridge.mapcraft.engine.buildStatus());
				buildNotif({ message: t(`components.options.build.${ret()}`) });
			}, 10);
			bridge.mapcraft.engine.build()
				.then((path) => {
					build.value = false;
					buildPath.value = path;
					buildStatus.value = 8;
					clearInterval(statusInterval as any);
					buildNotif({
						timeout: 7500,
						spinner: false,
						icon: 'handyman',
						message: t(`components.options.build.${ret()}`),
						actions: [
							{
								label: t('components.options.build.download'),
								color: 'yellow',
								handler: () => bridge.ipc.send('dialog::open-directory', buildPath.value)
							}
						]
					});
				})
				.catch((e) => bridge.log.error(e));
		};

		const notification = (command: ipcCommand) => {
			if (!storeMap.info.path || !storeUser.username)
				return;
			const route = path(getBuiltin(command.plugin));
			if (router.currentRoute.value.fullPath.localeCompare(route) !== 0) {
				$q.loading.show();
				router
					.push({ path: route })
					.finally(() => {
						$q.loading.hide();
						bridge.ipc.send('shell::new-command', command);
					});
			}
		};

		onBeforeMount(() => {
			bridge.ipc.receiveAll('update::start', (data: update) => {
				storeMap.updateData = data;
				router.push('/update');
			});

			bridge.log.info('Application finish to mounted');
			router.push('/map');
			interval = setInterval(() => {
				if (!bridge.mapcraft.logIsWatch() && !notif) {
					notif = $q.notify({
						group: false,
						timeout: 0,
						color: 'orange-7',
						spinner: QSpinnerPuff,
						position: 'bottom-right',
						message: t('app.logError'),
					});
				} else if (bridge.mapcraft.logIsWatch() && notif !== undefined) {
					notif();
					notif = undefined;
				}
			}, 2500);
			// Handle notifications
			bridge.ipc.receiveAll('notification::selected', notification);
		});

		onBeforeUnmount(() => {
			clearInterval(interval as any);
			bridge.ipc.remove('notification::selected', notification);
		});

		return {
			os,
			isBlur
		};
	}
});
</script>
