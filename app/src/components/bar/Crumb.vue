<template>
	<div class="crumb">
		<b v-if="map.info.name">{{ map.info.name }}</b>
		<template v-if="editor">
			<span v-if="map.info.name">›</span>
			<span>{{ $capitalize($t(`builtin.${editor}.menu.name`)) }}</span>
		</template>
		<button
			v-if="route.path !== '/companion' && route.path !== '/map'"
			type="button"
			class="k"
			@click="openPalette"
		>
			{{ $t('app.search') }}
			<kbd>Ctrl K</kbd>
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { globalStore } from '@/store/global';
import { mapStore } from '@/store/map';

const map = mapStore();
const route = useRoute();
const store = globalStore();
const editor = computed(() => store.plugin?.path);

const openPalette = () => store.paletteOpen = true;
</script>

<style scoped>
.crumb {
	flex: 1;
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 0 12px;
	font-size: 12px;
	color: #bbb;
	min-width: 0;
	white-space: nowrap;
	pointer-events: none;
}
.crumb b {
	color: #fff;
	font-weight: 500;
}
.k {
	margin-left: auto;
	display: flex;
	gap: 6px;
	align-items: center;
	border: 1px solid #555;
	border-radius: 6px;
	padding: 1px 8px;
	background: transparent;
	color: inherit;
	font: inherit;
	cursor: pointer;
	pointer-events: auto;
	-webkit-app-region: no-drag;
}
kbd {
	font: 11px ui-monospace, Consolas, monospace;
	color: #fff;
}
</style>
