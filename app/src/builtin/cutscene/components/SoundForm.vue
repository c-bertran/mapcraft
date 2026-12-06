<template>
	<div class="cs-pad">
		<McSelect :model-value="picked" :options="mapSounds" :label="$t('builtin.cutscene.seq.mapSound')" @update:model-value="pick" />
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
import { computed, inject } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McSelect } from '@/app/ui';
import { SOUND_SOURCES } from '@/app/core/mapFile';
import { sourceOf, soundId } from '@/app/core/gen/sound';
import { SOUNDS, type Cutscene, type SceneSound } from '../interface';

const props = defineProps<{ cutscene: Cutscene, sound: SceneSound }>();
const { t } = useI18n();
const valid = computed(() => /^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/.test(props.sound.sound));
const sources = SOUND_SOURCES.map((value) => ({ value, label: value }));
// Map sounds first; the field below still takes any id (vanilla sounds). Picking one copies its default source.
const sounds = inject(SOUNDS);
const mapSounds = computed(() => [{ value: '', label: t('builtin.cutscene.seq.mapSoundNone') }, ...(sounds?.value?.events ?? []).map((e) => ({ value: soundId(e.path), label: soundId(e.path) }))]);
const picked = computed(() => mapSounds.value.some((o) => o.value && o.value === props.sound.sound) ? props.sound.sound : '');
function pick(value: string | string[]) {
	const e = sounds?.value?.events.find((x) => soundId(x.path) === value);
	if (!e) return;
	props.sound.sound = soundId(e.path);
	props.sound.source = sourceOf(e) as SceneSound['source'];
}
const places = computed(() => [{ value: 'camera', label: t('builtin.cutscene.seq.atCamera') }, ...props.cutscene.actors.map((a) => ({ value: String(a.id), label: a.name }))]);
</script>
