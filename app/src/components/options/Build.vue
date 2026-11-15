<template>
	<article>
		<p>{{ $t('components.options.build.article.1') }}</p>
		<p>{{ $t('components.options.build.article.2') }}</p>
		<p>{{ $t('components.options.build.article.3') }}</p>
	</article>
	<div class="row justify-center align-center">
		<q-btn
			label="build"
			icon="handyman"
			color="light-green-8"
			class="button"
			:loading="isGenerate"
			@click="startGeneration"
		>
			<template v-slot:loading>
				<q-spinner-cube class="on-left" />
			</template>
		</q-btn>
		<div v-if="build || buildPath" class="row no-wrap align-center banner q-ma-md">
			<div style="width: 15%" class="row inline justify-center">
				<q-circular-progress
					:value="buildStatus * 12.6"
					:thickness="0.15"
					show-value
					size="4.5em"
					color="orange"
				>
					{{ buildStatus }}/8
				</q-circular-progress>
			</div>
			<span class="text-body2" style="width: 50%">{{ $capitalize($t(`components.options.build.${ret()}`)) }}</span>
			<q-btn
				v-if="buildStatus === 8 && buildPath"
				:label="$t('components.options.build.download')"
				icon="download"
				color="orange-7"
				style="width: 30%"
				@click="handleClick"
			/>
		</div>
	</div>
	<div class="column items-center q-mt-xl">
		<p>{{ $t('components.options.build.reinstall.text') }}</p>
		<q-btn
			:label="$t(`components.options.build.reinstall.${confirming ? 'confirm' : 'button'}`)"
			icon="restart_alt"
			:color="confirming ? 'red-8' : 'grey-8'"
			class="button"
			:loading="reinstalling"
			:disable="!map.info.path"
			@click="reinstall"
		/>
	</div>
</template>

<script lang="ts">
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import { defineComponent, inject, ref } from 'vue';
import type { Ref } from 'vue';
import { useQuasar } from 'quasar';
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

		const map = mapStore(), quasar = useQuasar(), { t } = useI18n();
		const confirming = ref(false), reinstalling = ref(false);
		// First click arms the button, second click wipes and reinstalls Mapcraft's packs.
		const reinstall = async () => {
			if (!confirming.value) { confirming.value = true; return; }
			confirming.value = false;
			reinstalling.value = true;
			try {
				await installWorld(map.info.path, true);
				quasar.notify({ type: 'positive', message: t('components.options.build.reinstall.done') });
			} catch (cause) {
				quasar.notify({ type: 'negative', message: String(cause) });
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
