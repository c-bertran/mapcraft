<template>
	<div class="cs-pad">
		<McSelect :model-value="line.voice ?? 'none'" :options="voices" :label="s('voice')" @update:model-value="setVoice" />
		<template v-if="line.voice">
			<div class="cs-voice">{{ shown.speaker ? `${shown.speaker}: ` : '' }}{{ shown.text }}</div>
			<div class="ed-hint">
				{{ s('voiceHint', { s: Number(shown.duration.toFixed(2)) }) }}
				<RouterLink :to="{ path: '/sound', query: voiceId === undefined ? {} : { id: String(voiceId) } }">{{ s('voiceEdit') }}</RouterLink>
			</div>
		</template>
		<McInput v-else v-model="line.speaker" :label="s('speaker')" :placeholder="s('speakerHint')" />
		<McSelect :model-value="String(line.actor ?? 'none')" :options="actors" :label="s('speakingActor')" @update:model-value="setActor" />
		<div class="ed-hint">{{ s('speakingActorHint') }}</div>
		<McInput v-if="!line.voice" v-model="line.text" :label="s('text')" :rows="3" :help="s('textHint')" />
		<div class="cs-cols" style="--n:2">
			<TimeInput :item="line" :label="s('when')" />
			<McInput v-if="!line.voice" v-model.number="line.duration" :label="s('duration')" type="number" :min="0" :step="0.05" suffix="s" />
		</div>
		<div>
			<div class="mc-label mb-1">{{ s('display') }}</div>
			<McSegmented v-model="line.display" :options="s.options(['subtitle', 'title', 'chat'], 'show_')" :aria-label="s('display')" />
			<div class="ed-hint">{{ s(`display_${line.display}`) }}</div>
		</div>
		<div class="ed-hint">{{ s('executor') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { McInput, McSegmented, McSelect } from '@/app/ui';
import { resolveDialogue } from '@/app/core/gen/sound';
import { SOUNDS, useSeq, type Cutscene, type Dialogue } from '../interface';
import TimeInput from './TimeInput.vue';

const props = defineProps<{ cutscene: Cutscene, line: Dialogue }>();
const s = useSeq();
const sounds = inject(SOUNDS);
const actors = computed(() => [{ value: 'none', label: s('noActor') }, ...props.cutscene.actors.map((a) => ({ value: String(a.id), label: a.name }))]);
const voiceSounds = computed(() => (sounds?.value?.events ?? []).filter((e) => e.kind === 'voice'));
const voices = computed(() => [{ value: 'none', label: s('noVoice') }, ...voiceSounds.value.map((e) => ({ value: e.path, label: e.text ? `${e.path} · ${e.text}` : e.path }))]);
const voiceId = computed(() => voiceSounds.value.find((e) => e.path === props.line.voice)?.id);
const shown = computed(() => sounds?.value ? resolveDialogue(sounds.value, props.line) : { ...props.line, text: props.line.text ?? '', duration: props.line.duration ?? 0 });

function setActor(value: string | string[]) {
	if (value === 'none') delete props.line.actor;
	else props.line.actor = Number(value);
}

function setVoice(value: string | string[]) {
	const line = props.line;
	if (value === 'none') {
		const { speaker, text, duration } = shown.value;
		delete line.voice;
		Object.assign(line, { speaker, text, duration: duration || 3 });
		return;
	}
	line.voice = String(value);
	delete line.speaker;
	delete line.text;
	delete line.duration;
}
</script>

<style scoped>
.cs-voice {
	padding: 6px 8px;
	border-radius: var(--r-input, 4px);
	background: var(--bg-sunken);
	font-size: 13px;
}
</style>
