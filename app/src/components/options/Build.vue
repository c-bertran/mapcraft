<template>
 <article>
  <p>{{ $t('components.options.build.article.1') }}</p>
  <p>{{ $t('components.options.build.article.2') }}</p>
  <p>{{ $t('components.options.build.article.3') }}</p>
 </article>
 <div class="column items-center gap-4">
  <McButton label="build" icon="handyman" variant="primary" class="button" :loading="build" @click="startGeneration" />
  <div v-if="build || buildPath" class="row items-center gap-2 banner">
   <progress :value="buildStatus" max="8" :aria-label="buildStatus + '/8'" /><span>{{ buildStatus }}/8</span>
   <span>{{ $capitalize($t(`components.options.build.${ret()}`)) }}</span>
   <McButton v-if="buildStatus === 8 && buildPath" :label="$t('components.options.build.download')" icon="download" @click="handleClick" />
  </div>
  <p>{{ $t('components.options.build.reinstall.text') }}</p>
  <McButton :label="$t(`components.options.build.reinstall.${confirming ? 'confirm' : 'button'}`)" icon="restart_alt" :variant="confirming ? 'danger' : 'secondary'" class="button" :loading="reinstalling" :disabled="!map.info.path" @click="reinstall" />
 </div>
</template>
<script lang="ts">
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import { defineComponent, inject, ref } from 'vue';
import type { Ref } from 'vue';
import { McButton, useToast } from '@/app/ui';
import { useI18n } from 'vue-i18n';
import { mapStore } from '@/store/map';
import { installWorld } from '@/app/world';

interface buildInject {
	build: Ref<boolean>,
	buildStatus: Ref<number>,
	buildPath: Ref<string | null>,
	buildStart: () => void
};

export default defineComponent({
	name: 'Build',
 components: { McButton },
	setup () {
		const isGenerate = ref<boolean>(false);
		const { build, buildPath, buildStart, buildStatus } = inject('build') as buildInject;

		const startGeneration = () => {
			if (build.value)
				return;
			buildStart();
		};

		const ret = () => buildStatus.value > 0
			? buildStatus.value
			: 1;

		const handleClick = () => { if (buildPath.value) void revealItemInDir(buildPath.value).catch(console.error); };

		const map = mapStore(), toast = useToast(), { t } = useI18n();
		const confirming = ref(false), reinstalling = ref(false);
		// First click arms the button, second click wipes and reinstalls Mapcraft's packs.
		const reinstall = async () => {
			if (!confirming.value) { confirming.value = true; return; }
			confirming.value = false;
			reinstalling.value = true;
			try {
				await installWorld(map.info.path, true);
				toast.info(t('components.options.build.reinstall.done'));
			} catch (cause) {
				toast.error(String(cause));
			} finally { reinstalling.value = false; }
		};

		return {
			map,
			confirming,
			reinstalling,
			reinstall,
			isGenerate,
			build,
			buildPath,
			buildStart,
			buildStatus,

			startGeneration,
			ret,
			handleClick
		};
	}
});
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
