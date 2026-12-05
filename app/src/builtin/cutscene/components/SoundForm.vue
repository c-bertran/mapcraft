<template>
	<div class="cs-pad">
		<McInput v-model="sound.sound" :label="$t('builtin.cutscene.seq.soundId')" mono :error="valid ? undefined : $t('builtin.cutscene.seq.soundInvalid')" :help="$t('builtin.cutscene.seq.soundHint')" />
		<div class="cs-cols" style="--n:2">
			<McInput v-model.number="sound.t" :label="$t('builtin.cutscene.seq.when')" type="number" :min="0" :step="0.05" suffix="s" />
			<McSelect v-model="sound.source" :options="sources" :label="$t('builtin.cutscene.seq.source')" />
		</div>
		<div class="cs-cols" style="--n:2">
			<McInput v-model.number="sound.volume" :label="$t('builtin.cutscene.seq.volume')" type="number" :min="0" :step="0.1" />
			<McInput v-model.number="sound.pitch" :label="$t('builtin.cutscene.seq.pitch')" type="number" :min="0.5" :max="2" :step="0.1" />
		</div>
		<McSelect :model-value="String(sound.at)" :options="places" :label="$t('builtin.cutscene.seq.soundAt')" @update:model-value="sound.at = $event === 'camera' ? 'camera' : Number($event)" />
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.soundAtHint') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McSelect } from '@/app/ui';
import type { Cutscene, SceneSound } from '../interface';

const props = defineProps<{ cutscene: Cutscene, sound: SceneSound }>();
const { t } = useI18n();
const valid = computed(() => /^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/.test(props.sound.sound));
const sources = ['master', 'music', 'record', 'weather', 'block', 'hostile', 'neutral', 'player', 'ambient', 'voice'].map((value) => ({ value, label: value }));
const places = computed(() => [{ value: 'camera', label: t('builtin.cutscene.seq.atCamera') }, ...props.cutscene.actors.map((a) => ({ value: String(a.id), label: a.name }))]);
</script>
