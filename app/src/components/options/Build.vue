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
			<progress :value="buildStatus" max="8" :aria-label="buildStatus + '/8'" />
			<span>{{ buildStatus }}/8</span>
			<span>{{ $capitalize($t(`components.options.build.${buildStatus > 0 ? buildStatus : 1}`)) }}</span>
			<McButton
				v-if="buildStatus === 8 && buildPath"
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
import { inject, ref } from 'vue';
import type { Ref } from 'vue';
import { McButton, useToast } from '@/app/ui';
import { useI18n } from 'vue-i18n';
import { mapStore } from '@/store/map';
import { installWorld } from '@/app/world';

const { build, buildPath, buildStart, buildStatus } = inject('build') as {
	build: Ref<boolean>;
	buildStatus: Ref<number>;
	buildPath: Ref<string | null>;
	buildStart: () => void;
};
const map = mapStore();
const toast = useToast();
const { t } = useI18n();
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
