<template>
	<div class="cs-pad">
		<McSelect :model-value="picked" :options="mapSounds" :label="s('mapSound')" @update:model-value="pick" />
		<McInput v-model="sound.sound" :label="s('soundId')" mono :error="valid ? undefined : s('soundInvalid')" :help="s('soundHint')" />
		<div class="cs-cols" style="--n:2">
			<TimeInput :item="sound" :label="s('when')" />
			<McSelect v-model="sound.source" :options="SOUND_SOURCES.map((value) => ({ value, label: value }))" :label="s('source')" />
		</div>
		<div class="cs-cols" style="--n:2">
			<McInput v-model.number="sound.volume" :label="s('volume')" type="number" :min="0" :step="0.1" />
			<McInput v-model.number="sound.pitch" :label="s('pitch')" type="number" :min="0.5" :max="2" :step="0.1" />
		</div>
		<McSelect :model-value="String(sound.at)" :options="places" :label="s('soundAt')" @update:model-value="sound.at = $event === 'camera' ? 'camera' : Number($event)" />
		<div class="ed-hint">{{ s('soundAtHint') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { McInput, McSelect } from '@/app/ui';
import { SOUND_SOURCES } from '@/app/core/mapFile';
import { sourceOf, soundId } from '@/app/core/gen/sound';
import { SOUNDS, useSeq, type Cutscene, type SceneSound } from '../interface';
import TimeInput from './TimeInput.vue';

const props = defineProps<{ cutscene: Cutscene, sound: SceneSound }>();
const s = useSeq();
const sounds = inject(SOUNDS);
const valid = computed(() => /^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/.test(props.sound.sound));
const mapSounds = computed(() => [{ value: '', label: s('mapSoundNone') }, ...(sounds?.value?.events ?? []).map((e) => ({ value: soundId(e.path), label: soundId(e.path) }))]);
const picked = computed(() => mapSounds.value.some((o) => o.value && o.value === props.sound.sound) ? props.sound.sound : '');
const places = computed(() => [{ value: 'camera', label: s('atCamera') }, ...props.cutscene.actors.map((a) => ({ value: String(a.id), label: a.name }))]);

function pick(value: string | string[]) {
	const e = sounds?.value?.events.find((x) => soundId(x.path) === value);
	if (!e) return;
	props.sound.sound = soundId(e.path);
	props.sound.source = sourceOf(e) as SceneSound['source'];
}
</script>
