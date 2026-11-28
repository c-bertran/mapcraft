<template>
	<div class="titlebar-title" data-tauri-drag-region>
		<img src="imgs/app/icon_small.png" />
		<span>
			{{ $t('app.title') }}
		</span>
	</div>
	<bar-crumb />
	<div class="titlebar-buttons">
		<div
			:title="$t('app.fullscreen')"
			@click="() => click('fullscreen')"
		>
			<span class="material-icons" aria-hidden="true">
				{{ (!isFullscreen) ? 'fullscreen' : 'fullscreen_exit' }}
			</span>
		</div>
		<i></i>
		<div :title="$t('app.minimize')" @click="() => click('minimize')">
				<span class="material-icons" aria-hidden="true">remove</span>
			</div>
			<div :title="$t('app.maximize')" @click="() => click('maximize')">
				<span class="material-icons min-max" aria-hidden="true">
					{{ (!isMaximize) ? 'filter_none' : 'check_box_outline_blank' }}
				</span>
			</div>
		<div class="close-button" :title="$t('app.close')" @click="() => click('close')">
			<span class="material-icons" aria-hidden="true">close</span>
		</div>
	</div>
</template>

<script lang="ts">
import { getCurrentWindow } from '@tauri-apps/api/window';
import { defineComponent, ref } from 'vue';
import BarCrumb from './Crumb.vue';

export default defineComponent({
	name: 'BarWindows',
	components: { BarCrumb },
	setup () {
		const isMaximize = ref(false);
		const isFullscreen = ref(false);

		const click = (type: string) => {
			switch (type) {

			case 'close':
				void getCurrentWindow().close();
				break;
			case 'fullscreen':
				void getCurrentWindow().setFullscreen(!isFullscreen.value);
				isFullscreen.value = !isFullscreen.value;
				break;
			case 'maximize':
				void getCurrentWindow().toggleMaximize();
				isMaximize.value = !isMaximize.value;
				break;
			case 'minimize':
			default:
				void getCurrentWindow().minimize();
			}
		};

		return {
			isMaximize,
			isFullscreen,
			click
		};
	}
});
</script>
