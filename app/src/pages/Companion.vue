<template>
	<div class="companion">
		<header>
			<strong>{{ $t('pages.companion.title') }}</strong>
			<span :class="logWatched ? 'live' : 'off'">
				{{ logWatched ? $t('components.status.bridgeOn') : $t('components.status.bridgeOff') }}
			</span>
			<mc-button
				class="back"
				variant="ghost"
				:size="24"
				icon="close_fullscreen"
				:label="$t('pages.companion.back')"
				@click="back"
			/>
		</header>

		<section class="gap-box">
			<span v-if="global.unsynced > 0 && global.lastSave > global.lastReload" class="gap">
				<mc-icon name="sync_problem" :size="16" />{{ $t('pages.companion.gap', { n: global.unsynced }, global.unsynced) }}
			</span>
			<span v-else class="ok">{{ $t('pages.companion.synced') }}</span>
			<mc-button
				variant="generate"
				:size="24"
				icon="deployed_code"
				:label="$t('components.status.generate')"
				:loading="busy"
				:disabled="!map.info.path"
				@click="generate"
			/>
		</section>

		<h3>{{ $t('pages.companion.events') }}</h3>
		<mc-empty v-if="!events.length" icon="sensors" :title="$t('pages.companion.empty')" />
		<ul v-else>
			<li v-for="e in events" :key="e.id">
				<span class="kind">{{ e.kind }}</span>
				<span class="coords">{{ e.coords }}</span>
				<time>{{ e.time }}</time>
			</li>
		</ul>
	</div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { McButton, McEmpty, McIcon, useToast } from '@/app/ui';
import { logWatched, onShellCommand } from '@/app/shellWatch';
import { useGenerate } from '@/components/status/generate';
import { leaveCompanion } from '@/components/status/companion';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';
import type { ipcCommand } from '@/types';

const { t } = useI18n();
const router = useRouter();
const global = globalStore();
const map = mapStore();
const { busy, generate } = useGenerate();
const back = () => leaveCompanion(router).catch((e) => useToast().error(String(e)));

const KEEP = 10;
const events = ref<{ id: number; kind: string; coords: string; time: string }[]>([]);
let seq = 0;
const fmt = (p: number[]) => p.map((n) => Math.round(Number(n) * 10) / 10).join(', ');

const unsubscribe = onShellCommand((c: ipcCommand) => {
	const d = c.ret.data;
	let kind: string;
	let coords: string;
	if (d?.type === 'add-point' && d.coordinates?.point) {
		kind = t('pages.companion.point');
		coords = fmt(d.coordinates.point);
	} else if (d?.coordinates?.p1 && d.coordinates.p2) {
		kind = t('pages.companion.zone');
		coords = `${fmt(d.coordinates.p1)} → ${fmt(d.coordinates.p2)}`;
	} else {
		return;
	}
	const event = { id: seq++, kind, coords, time: new Date().toLocaleTimeString() };
	events.value = [event, ...events.value].slice(0, KEEP);
});
onBeforeUnmount(unsubscribe);
</script>

<style scoped>
.companion {
	height: 100%;
	display: flex;
	flex-direction: column;
	gap: 10px;
	padding: 10px;
	overflow: auto;
	font-size: var(--fs-sm);
}
header {
	display: flex;
	align-items: center;
	gap: 10px;
}
.back {
	margin-left: auto;
}
.live, .off {
	display: flex;
	align-items: center;
	gap: 6px;
	color: var(--text-muted);
}
.live {
	color: var(--success);
}
.live::before, .off::before {
	content: "";
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: currentColor;
}
.gap-box {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	padding: 8px;
	background: var(--bg-panel);
	border: 1px solid var(--border);
	border-radius: 4px;
}
.gap {
	color: var(--warning);
	display: flex;
	align-items: center;
	gap: 4px;
}
.ok {
	color: var(--text-muted);
}
h3 {
	margin: 0;
	font-size: var(--fs-sm);
	color: var(--text-muted);
	font-weight: 600;
}
ul {
	list-style: none;
	margin: 0;
	padding: 0;
	display: flex;
	flex-direction: column;
	gap: 4px;
}
li {
	display: grid;
	grid-template-columns: auto 1fr auto;
	gap: 8px;
	padding: 6px 8px;
	background: var(--bg-panel);
	border: 1px solid var(--border);
	border-radius: 4px;
}
.kind {
	font-weight: 600;
}
.coords {
	font-family: monospace;
	color: var(--text-muted);
	overflow: hidden;
	text-overflow: ellipsis;
}
time {
	color: var(--text-faint);
}
</style>
