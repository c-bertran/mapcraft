<template>
	<article>
		<p>{{ $t('components.options.build.article.1') }}</p>
		<p>{{ $t('components.options.build.article.2') }}</p>
		<p>{{ $t('components.options.build.article.3') }}</p>
	</article>
	<div class="column items-center gap-4">
		<McButton
			label="build"
			icon="handyman"
			variant="primary"
			class="button"
			:loading="build"
			@click="startGeneration"
		/>
		<div v-if="build || buildPath" class="row items-center gap-2 banner">
			<progress :value="progress" max="3" :aria-label="label" />
			<span>{{ label }}</span>
			<McButton
				v-if="buildStatus === 4 && buildPath"
				:label="$t('components.options.build.download')"
				icon="download"
				@click="reveal"
			/>
		</div>
		<p>{{ $t('components.options.build.reinstall.text') }}</p>
		<McButton
			:label="$t(`components.options.build.reinstall.${confirming ? 'confirm' : 'button'}`)"
			icon="restart_alt"
			:variant="confirming ? 'danger' : 'secondary'"
			class="button"
			:loading="reinstalling"
			:disabled="!map.info.path"
			@click="reinstall"
		/>
	</div>
</template>

<script setup lang="ts">
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import { computed, inject, ref } from 'vue';
import type { Ref } from 'vue';
import { McButton, useToast } from '@/app/ui';
import { useI18n } from 'vue-i18n';
import { mapStore } from '@/store/map';
import { installWorld } from '@/app/world';

const { build, buildPath, buildStart, buildStatus, buildFiles } = inject('build') as {
	build: Ref<boolean>;
	buildStatus: Ref<number>;
	buildFiles: Ref<[number, number]>;
	buildPath: Ref<string | null>;
	buildStart: () => void;
};
const map = mapStore();
const toast = useToast();
const { t } = useI18n();

// Steps 1-3 fill one third each; the zip steps advance with their files.
const progress = computed(() => {
	if (buildStatus.value >= 4) return 3;
	const [done, total] = buildFiles.value;
	return Math.max(0, buildStatus.value - 1) + (total ? done / total : 0);
});
const label = computed(() => {
	const step = t(`components.options.build.${Math.min(Math.max(buildStatus.value, 1), 4)}`);
	const [done, total] = buildFiles.value;
	return buildStatus.value < 4 && total ? `${step} · ${done}/${total}` : step;
});
const confirming = ref(false);
const reinstalling = ref(false);

function startGeneration() {
	if (!build.value) buildStart();
}

function reveal() {
	if (buildPath.value) void revealItemInDir(buildPath.value).catch(console.error);
}

async function reinstall() {
	if (!confirming.value) {
		confirming.value = true;
		return;
	}
	confirming.value = false;
	reinstalling.value = true;
	try {
		await installWorld(map.info.path, true);
		toast.info(t('components.options.build.reinstall.done'));
	} catch (cause) {
		toast.error(String(cause));
	} finally {
		reinstalling.value = false;
	}
}
</script>

<style scoped>
.button {
	width: 75%;
}

.banner {
	width: 100%;
	align-items: center;
	justify-content: space-around;
}
</style>
