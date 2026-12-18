<template>
	<div class="ed-insp">
		<McSection v-model:open="open.entries" :title="$t(`${P}.entries`)" :summary="String(npc.entries.length)">
			<div class="ed-hint">{{ $t(`${P}.entriesHint`) }}</div>
			<div v-for="(e, i) in npc.entries" :key="i" class="np-card">
				<div class="np-head">
					<b>{{ i + 1 }}</b>
					<McSelect class="grow" :model-value="e.line" :options="lineOptions" :aria-label="$t(`${P}.startLine`)" @update:model-value="edit((n) => { n.entries[i].line = Number($event); })" />
					<McButton variant="ghost" :size="24" icon="arrow_upward" :disabled="i === 0" :aria-label="$t(`${P}.up`)" @click="edit((n) => move(n.entries, i, -1))" />
					<McButton variant="ghost" :size="24" icon="arrow_downward" :disabled="i === npc.entries.length - 1" :aria-label="$t(`${P}.down`)" @click="edit((n) => move(n.entries, i, 1))" />
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.removeEntry`)" @click="edit((n) => { n.entries.splice(i, 1); })" />
				</div>
				<CondEditor :model-value="e.when" :refs="refs" @update:model-value="edit((n) => setWhen(n.entries[i], $event))" />
			</div>
			<McButton :size="24" icon="add" :label="$t(`${P}.addEntry`)" :disabled="!npc.lines.length" @click="edit((n) => { n.entries.push({ line: n.lines[0].id }); })" />
		</McSection>

		<McSection v-model:open="open.lines" :title="$t(`${P}.lines`)" :summary="String(npc.lines.length)">
			<div v-for="(l, i) in npc.lines" :key="l.id" class="np-card">
				<div class="np-head">
					<b class="mono">#{{ l.id }}</b>
					<McSegmented :model-value="l.speaker" :options="speakers" :aria-label="$t(`${P}.speaker`)" @update:model-value="edit((n) => { n.lines[i].speaker = $event; })" />
					<span class="grow" />
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.removeLine`)" @click="edit((n) => removeLine(n, l.id))" />
				</div>
				<McInput :rows="3" :debounce="300" :model-value="l.text" :error="l.text ? undefined : '!'" :aria-label="$t(`${P}.text`)" @update:model-value="text(i, $event)" />
				<div class="insp">
					<label>{{ $t(`${P}.voice`) }}</label>
					<McSelect :model-value="l.voice ?? ''" :options="voices(l.voice)" @update:model-value="edit((n) => opt(n.lines[i], 'voice', String($event) || undefined))" />
					<label>{{ $t(`${P}.next`) }}</label>
					<McSelect :model-value="l.next ?? ''" :options="nextOptions" @update:model-value="edit((n) => opt(n.lines[i], 'next', $event === '' ? undefined : Number($event)))" />
				</div>
				<div class="np-sub">{{ $t(`${P}.effects`) }}</div>
				<EffectsEditor :model-value="l.effects" :refs="refs" @update:model-value="edit((n) => { n.lines[i].effects = $event; })" />
				<div class="np-sub">{{ $t(`${P}.choices`) }}</div>
				<div v-for="(c, j) in l.choices" :key="j" class="np-choice">
					<div class="np-head">
						<McInput class="grow" :debounce="300" :model-value="c.text" :error="c.text ? undefined : '!'" :aria-label="$t(`${P}.choiceText`)" @update:model-value="choiceText(i, j, $event)" />
						<McSelect :model-value="c.next ?? ''" :options="nextOptions" :aria-label="$t(`${P}.next`)" @update:model-value="edit((n) => opt(n.lines[i].choices[j], 'next', $event === '' ? undefined : Number($event)))" />
						<McButton variant="ghost" :size="24" icon="close" :aria-label="$t(`${P}.removeChoice`)" @click="edit((n) => { n.lines[i].choices.splice(j, 1); })" />
					</div>
					<CondEditor :model-value="c.when" :refs="refs" @update:model-value="edit((n) => setWhen(n.lines[i].choices[j], $event))" />
					<EffectsEditor :model-value="c.effects" :refs="refs" @update:model-value="edit((n) => { n.lines[i].choices[j].effects = $event; })" />
				</div>
				<McButton :size="24" icon="add" :label="$t(`${P}.addChoice`)" @click="edit((n) => { n.lines[i].choices.push({ text: $t(`${P}.newChoice`), effects: [] }); })" />
			</div>
			<McButton :size="24" icon="add" :label="$t(`${P}.addLine`)" @click="addLine" />
		</McSection>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSection, McSegmented, McSelect } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import { move, nextId, refsOf, removeLine, type Cond, type Npc } from '../logic';
import CondEditor from './CondEditor.vue';
import EffectsEditor from './EffectsEditor.vue';

const props = defineProps<{ npc: Npc, map: MapData }>();
const emit = defineEmits<{ edit: [fn: (npc: Npc) => void] }>();
const { t } = useI18n();
const P = 'builtin.npc.main.dlg';
const open = reactive({ entries: true, lines: true });
const edit = (fn: (npc: Npc) => void) => emit('edit', fn);
const refs = computed(() => refsOf(props.map));

const speakers = (['npc', 'player'] as const).map((value) => ({ value, label: t(`${P}.${value}`) }));
const clip = (s: string) => (s.length > 32 ? `${s.slice(0, 32)}…` : s);
type Opt = { value: string | number; label: string };
const lineOptions = computed<Opt[]>(() => props.npc.lines.map((l) => ({ value: l.id, label: `#${l.id} ${clip(l.text)}` })));
const nextOptions = computed<Opt[]>(() => [{ value: '', label: t(`${P}.end`) }, ...lineOptions.value]);
const voiceEvents = computed(() => props.map.sounds.events.filter((e) => e.kind === 'voice').map((e) => e.path));
const voices = (current?: string): Opt[] => [{ value: '', label: t(`${P}.noVoice`) }, ...(current && !voiceEvents.value.includes(current) ? [current] : voiceEvents.value).map((value) => ({ value, label: value }))];

// An unset optional key is removed, not stored as undefined.
function opt<T extends object, K extends keyof T>(o: T, key: K, value: T[K] | undefined) {
	if (value === undefined) delete o[key];
	else o[key] = value;
}
const setWhen = (o: { when?: Cond }, when?: Cond) => opt(o, 'when', when);
const text = (i: number, v: string | number) => {
	if (String(v)) edit((n) => { n.lines[i].text = String(v); });
};
const choiceText = (i: number, j: number, v: string | number) => {
	if (String(v)) edit((n) => { n.lines[i].choices[j].text = String(v); });
};
const addLine = () => edit((n) => {
	n.lines.push({ id: nextId(n.lines), speaker: 'npc', text: t(`${P}.newLine`), choices: [], effects: [] });
});
</script>

<style scoped>
.np-card { border: 1px solid var(--border); border-radius: var(--r-control); padding: 6px; margin-bottom: 8px; background: var(--bg-input); display: grid; gap: 6px; }
.np-head { display: flex; align-items: center; gap: 6px; }
.np-sub { font-size: var(--fs-sm); color: var(--text-muted); }
.np-choice { display: grid; gap: 4px; padding: 6px; border-left: 2px solid var(--border); }
</style>
