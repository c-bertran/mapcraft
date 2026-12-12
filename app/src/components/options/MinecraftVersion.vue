<template>
	<div class="version">
		<McSelect
			:model-value="map.minecraftVersion" :options="options" :disabled="!map.info.path || busy"
			:label="$t('components.options.minecraftVersion.title')"
			:help="map.info.path ? $t('components.options.minecraftVersion.help') : $t('components.options.minecraftVersion.noMap')"
			@update:model-value="change($event as string)"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McSelect, useToast } from '@/app/ui';
import { LATEST_VERSION, SUPPORTED_VERSIONS } from '@/app/core/versions';
import { retargetWorld } from '@/app/world';
import { mapStore } from '@/store/map';

const map = mapStore(), toast = useToast(), { t } = useI18n();
const busy = ref(false);
const options = computed(() => SUPPORTED_VERSIONS.map((v) => ({
	value: v,
	label: v === LATEST_VERSION ? `Java ${v} (${t('components.options.minecraftVersion.latest')})` : `Java ${v}`,
})));

async function change(version: string) {
	if (version === map.minecraftVersion || !map.info.path) return;
	busy.value = true;
	try {
		await retargetWorld(map.info.path, version);
		map.setMinecraftVersion(version);
		toast.info(t('components.options.minecraftVersion.changed', { v: version }));
	} catch (e) {
		console.error(e);
		toast.error(String(e));
	} finally {
		busy.value = false;
	}
}
</script>

<style scoped>
.version {
	max-width: 320px;
}
</style>
