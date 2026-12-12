<template>
	<footer class="status">
		<span :class="logWatched ? 'live' : 'off'">
			{{ logWatched ? $t('components.status.bridgeOn') : $t('components.status.bridgeOff') }}
			<template v-if="player"> · {{ player }}</template>
		</span>
		<span>Minecraft {{ map.minecraftVersion }}</span>
		<span v-if="global.lastSave">{{ $t('components.status.saved', { s: ago }) }}</span>
		<span v-if="global.unsynced > 0 && global.lastSave > global.lastReload" class="gap">
			<mc-icon name="sync_problem" :size="16" />
			{{ $t('components.status.pending', { n: global.unsynced }, global.unsynced) }}
		</span>
		<mc-button
			class="side"
			variant="ghost"
			:size="24"
			icon="picture_in_picture_alt"
			:label="$t('pages.companion.open')"
			@click="openCompanion"
		/>
		<mc-button
			class="gen"
			variant="generate"
			:size="24"
			icon="deployed_code"
			:label="$t('components.status.generate')"
			:loading="busy"
			:disabled="!map.info.path"
			@click="generate"
		/>
	</footer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import { McButton, McIcon, useToast } from '@/app/ui';
import { logWatched } from '@/app/shellWatch';
import { useGenerate } from './generate';
import { enterCompanion } from './companion';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';
import { userStore } from '@/store/user';

const global = globalStore();
const map = mapStore();
const player = computed(() => userStore().minecraftUsername?.trim());
const now = ref(Date.now());
const timer = setInterval(() => {
	now.value = Date.now();
}, 1000);
onBeforeUnmount(() => clearInterval(timer));
const ago = computed(() => Math.max(0, Math.round((now.value - global.lastSave) / 1000)));

const { busy, generate } = useGenerate();
const router = useRouter();
const openCompanion = () => enterCompanion(router).catch((e) => useToast().error(String(e)));
</script>

<style scoped>
.status {
	height: 26px;
	flex: none;
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 0 0 0 10px;
	background: var(--bg-app);
	border-top: 1px solid var(--border);
	font-size: var(--fs-sm);
	color: var(--text-muted);
	overflow: hidden;
	white-space: nowrap;
}
.live {
	display: flex;
	align-items: center;
	gap: 6px;
	color: var(--success);
}
.off {
	display: flex;
	align-items: center;
	gap: 6px;
}
.live::before, .off::before {
	content: "";
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: currentColor;
}
.gap {
	color: var(--warning);
	display: flex;
	align-items: center;
	gap: 4px;
}
.side {
	margin-left: auto;
}
.gen {
	height: 100%;
	border-radius: 0;
}
</style>
