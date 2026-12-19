<template>
	<div class="ed-insp">
		<McSection v-model:open="open.line" :title="$t(`${P}.lineTitle`, { n: line.id })" :summary="$t(`${P}.${line.speaker}`)">
			<div class="np-head">
				<McSegmented :model-value="line.speaker" :options="speakers" :aria-label="$t(`${P}.speaker`)" @update:model-value="edit((l) => { l.speaker = $event; })" />
				<span class="grow" />
				<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.removeLine`)" @click="emit('remove')" />
			</div>
			<McInput :rows="4" :debounce="300" :model-value="line.text" :error="line.text ? undefined : '!'" :aria-label="$t(`${P}.text`)" @update:model-value="text($event)" />
			<div class="insp">
				<label>{{ $t(`${P}.voice`) }}</label>
				<McSelect :model-value="line.voice ?? ''" :options="voices(line.voice)" @update:model-value="edit((l) => opt(l, 'voice', String($event) || undefined))" />
				<label>{{ line.choices.length ? $t(`${P}.otherwise`) : $t(`${P}.next`) }}</label>
				<McSelect :model-value="line.next ?? ''" :options="nextOptions" @update:model-value="edit((l) => opt(l, 'next', $event === '' ? undefined : Number($event)))" />
			</div>
			<div v-if="line.choices.length" class="ed-hint">{{ $t(`${P}.otherwiseHint`) }}</div>
		</McSection>
		<McSection v-model:open="open.effects" :title="$t(`${P}.effects`)" :summary="String(line.effects.length)">
			<EffectsEditor :model-value="line.effects" :refs="refs" @update:model-value="edit((l) => { l.effects = $event; })" />
		</McSection>
		<McSection v-model:open="open.choices" :title="$t(`${P}.choices`)" :summary="String(line.choices.length)">
			<div v-for="(c, j) in line.choices" :key="j" class="np-choice">
				<div class="np-head">
					<McInput class="grow" :debounce="300" :model-value="c.text" :error="c.text ? undefined : '!'" :aria-label="$t(`${P}.choiceText`)" @update:model-value="choiceText(j, $event)" />
					<McButton variant="ghost" :size="24" icon="arrow_upward" :disabled="j === 0" :aria-label="$t(`${P}.up`)" @click="edit((l) => move(l.choices, j, -1))" />
					<McButton variant="ghost" :size="24" icon="close" :aria-label="$t(`${P}.removeChoice`)" @click="edit((l) => { l.choices.splice(j, 1); })" />
				</div>
				<McSelect :model-value="c.next ?? ''" :options="nextOptions" :aria-label="$t(`${P}.next`)" @update:model-value="edit((l) => opt(l.choices[j], 'next', $event === '' ? undefined : Number($event)))" />
				<CondEditor :model-value="c.when" :refs="refs" @update:model-value="edit((l) => setWhen(l.choices[j], $event))" />
				<EffectsEditor :model-value="c.effects" :refs="refs" @update:model-value="edit((l) => { l.choices[j].effects = $event; })" />
			</div>
			<McButton :size="24" icon="add" :label="$t(`${P}.addChoice`)" @click="edit((l) => { l.choices.push({ text: $t(`${P}.newChoice`), effects: [] }); })" />
		</McSection>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSection, McSegmented, McSelect } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import { lineOptions, move, opt, refsOf, type Cond, type Line, type Npc } from '../logic';
import CondEditor from './CondEditor.vue';
import EffectsEditor from './EffectsEditor.vue';

const props = defineProps<{ npc: Npc, line: Line, map: MapData }>();
const emit = defineEmits<{ edit: [fn: (npc: Npc) => void], remove: [] }>();
const { t } = useI18n();
const P = 'builtin.npc.main.dlg';
const open = reactive({ line: true, effects: true, choices: true });
const id = computed(() => props.line.id);
const edit = (fn: (l: Line) => void) => emit('edit', (n) => {
	const l = n.lines.find((x) => x.id === id.value);
	if (l) fn(l);
});
const refs = computed(() => refsOf(props.map));

const speakers = (['npc', 'player'] as const).map((value) => ({ value, label: t(`${P}.${value}`) }));
type Opt = { value: string | number; label: string };
const nextOptions = computed<Opt[]>(() => [{ value: '', label: t(`${P}.end`) }, ...lineOptions(props.npc)]);
const voiceEvents = computed(() => props.map.sounds.events.filter((e) => e.kind === 'voice').map((e) => e.path));
const voices = (current?: string): Opt[] => [{ value: '', label: t(`${P}.noVoice`) }, ...(current && !voiceEvents.value.includes(current) ? [current] : voiceEvents.value).map((value) => ({ value, label: value }))];

const setWhen = (o: { when?: Cond }, when?: Cond) => opt(o, 'when', when);
const text = (v: string | number) => {
	if (String(v)) edit((l) => { l.text = String(v); });
};
const choiceText = (j: number, v: string | number) => {
	if (String(v)) edit((l) => { l.choices[j].text = String(v); });
};
</script>

<style scoped>
.np-head { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.np-choice { display: grid; gap: 4px; padding: 6px; margin-bottom: 6px; border-left: 2px solid var(--border); }
</style>
