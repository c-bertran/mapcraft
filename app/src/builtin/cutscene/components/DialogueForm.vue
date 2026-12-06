<template>
	<div class="cs-pad">
		<McSelect :model-value="line.voice ?? 'none'" :options="voices" :label="$t('builtin.cutscene.seq.voice')" @update:model-value="setVoice" />
		<template v-if="line.voice">
			<div class="cs-voice">{{ shown.speaker ? `${shown.speaker}: ` : '' }}{{ shown.text }}</div>
			<div class="cs-hint">{{ $t('builtin.cutscene.seq.voiceHint', { s: Number(shown.duration.toFixed(2)) }) }} <RouterLink :to="{ path: '/sound', query: voiceId === undefined ? {} : { id: String(voiceId) } }">{{ $t('builtin.cutscene.seq.voiceEdit') }}</RouterLink></div>
		</template>
		<McInput v-else v-model="line.speaker" :label="$t('builtin.cutscene.seq.speaker')" :placeholder="$t('builtin.cutscene.seq.speakerHint')" />
		<McSelect :model-value="String(line.actor ?? 'none')" :options="actors" :label="$t('builtin.cutscene.seq.speakingActor')" @update:model-value="setActor" />
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.speakingActorHint') }}</div>
		<McInput v-if="!line.voice" v-model="line.text" :label="$t('builtin.cutscene.seq.text')" :rows="3" :help="$t('builtin.cutscene.seq.textHint')" />
		<div class="cs-cols" style="--n:2">
			<McInput v-model.number="line.t" :label="$t('builtin.cutscene.seq.when')" type="number" :min="0" :step="0.05" suffix="s" />
			<McInput v-if="!line.voice" v-model.number="line.duration" :label="$t('builtin.cutscene.seq.duration')" type="number" :min="0" :step="0.05" suffix="s" />
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.display') }}</div>
			<McSegmented v-model="line.display" :options="displays" :aria-label="$t('builtin.cutscene.seq.display')" />
			<div class="cs-hint">{{ $t(`builtin.cutscene.seq.display_${line.display}`) }}</div>
		</div>
		<div class="cs-hint">{{ $t('builtin.cutscene.seq.executor') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McSegmented, McSelect } from '@/app/ui';
import { resolveDialogue } from '@/app/core/gen/sound';
import { SOUNDS, type Cutscene, type Dialogue } from '../interface';

const props = defineProps<{ cutscene: Cutscene, line: Dialogue }>();
const { t } = useI18n();
const sounds = inject(SOUNDS);
const actors = computed(() => [{ value: 'none', label: t('builtin.cutscene.seq.noActor') }, ...props.cutscene.actors.map((a) => ({ value: String(a.id), label: a.name }))]);
function setActor(value: string | string[]) { if (value === 'none') delete props.line.actor; else props.line.actor = Number(value); }
const displays = computed(() => (['subtitle', 'title', 'chat'] as const).map((value) => ({ value, label: t(`builtin.cutscene.seq.show_${value}`) })));
const voiceSounds = computed(() => (sounds?.value?.events ?? []).filter((e) => e.kind === 'voice'));
const voices = computed(() => [{ value: 'none', label: t('builtin.cutscene.seq.noVoice') }, ...voiceSounds.value.map((e) => ({ value: e.path, label: e.text ? `${e.path} · ${e.text}` : e.path }))]);
const voiceId = computed(() => voiceSounds.value.find((e) => e.path === props.line.voice)?.id);
const shown = computed(() => sounds?.value ? resolveDialogue(sounds.value, props.line) : { ...props.line, text: props.line.text ?? '', duration: props.line.duration ?? 0 });
// A line has a voice (its text comes from the sound) or its own text: switching keeps what was shown.
function setVoice(value: string | string[]) {
	const line = props.line;
	if (value === 'none') {
		const { speaker, text, duration } = shown.value;
		delete line.voice;
		Object.assign(line, { speaker, text, duration: duration || 3 });
		return;
	}
	line.voice = String(value);
	delete line.speaker; delete line.text; delete line.duration;
}
</script>

<style scoped>
.cs-voice { padding: 6px 8px; border-radius: var(--r-input, 4px); background: var(--bg-sunken); font-size: 13px; }
</style>
