<template>
	<McSelect v-if="field.kind === 'zone' || field.kind === 'cutscene' || field.kind === 'flow'" :label="label" :model-value="Number(value)" :options="ids" @update:model-value="set($event)" />
	<div v-else-if="field.kind === 'advancement'" class="fl-adv">
		<McSelect :label="label" :model-value="Number(value)" :options="advancements" :help="advancementHint" @update:model-value="set($event)" />
		<RouterLink v-if="advancements.some((a) => a.value === value)" :to="{ path: '/advancement', query: { id: String(value) } }">{{ $t(`${P}.insp.openAdvancement`) }}</RouterLink>
		<RouterLink :to="{ path: '/advancement', query: { new: 'detector' } }">{{ $t(`${P}.insp.newDetector`) }}</RouterLink>
	</div>
	<McSelect v-else-if="field.kind === 'criterion'" :label="label" :model-value="String(value)" :options="criteria" @update:model-value="set($event)" />
	<McSelect v-else-if="field.kind === 'cutscene_event'" :label="label" :model-value="Number(value)" :options="cutsceneEvents" @update:model-value="set($event)" />
	<McSelect v-else-if="field.kind === 'music'" :label="label" :model-value="Number(value)" :options="musics" @update:model-value="set($event)" />
	<McCombobox v-else-if="field.kind === 'sound'" :label="label" :model-value="String(value)" :options="sounds" @update:model-value="set($event)" />
	<McSelect v-else-if="field.kind === 'flag'" :label="label" :model-value="String(value)" :options="flags" :help="flagHint" @update:model-value="set($event)" />
	<McInput v-else-if="field.kind === 'int'" :label="label" type="number" :step="1" :model-value="Number(value)" :debounce="300" @update:model-value="num($event, true)" />
	<McInput v-else-if="field.kind === 'number'" :label="label" type="number" :min="0" :model-value="Number(value)" :debounce="300" :suffix="field.key === 'every' || field.key === 'cooldown' || field.key === 'seconds' ? 's' : undefined" @update:model-value="num($event, false)" />
	<McInput v-else-if="field.kind === 'text'" :label="label" :model-value="String(value)" :debounce="300" @update:model-value="set(String($event))" />
	<McInput v-else-if="field.kind === 'command'" :label="label" mono :rows="4" :model-value="String(value)" :debounce="300" @update:model-value="set(String($event))" />
	<McItemPicker v-else-if="field.kind === 'item' || field.kind === 'entity'" :label="label" :kind="field.kind === 'item' ? 'item' : 'entity_type'" :model-value="String(value)" @update:model-value="set($event)" />
	<McCombobox v-else-if="field.kind === 'effect'" :label="label" :model-value="String(value)" :options="effects" @update:model-value="set($event)" />
	<McSelect v-else-if="field.kind === 'gamemode' || field.kind === 'select'" :label="label" :model-value="String(value)" :options="choices" @update:model-value="set($event)" />
	<McCoords v-else-if="field.kind === 'pos'" :label="label" :model-value="pos" @update:model-value="set($event)" />
	<McSwitch v-else-if="field.kind === 'bool'" :label="label" :model-value="value === true" @update:model-value="set($event)" />
	<div v-else-if="field.kind === 'who'" class="fl-who">
		<McSelect :label="label" :model-value="who.kind" :options="whoKinds" @update:model-value="kind(String($event))" />
		<McSelect v-if="who.kind === 'zone'" :label="$t(`${P}.insp.pickZone`)" :model-value="who.zone" :options="zones" @update:model-value="set({ kind: 'zone', zone: Number($event) })" />
		<McInput v-if="who.kind === 'selector'" :label="$t(`${P}.insp.selector`)" mono :model-value="who.selector ?? ''" :debounce="300" :help="$t(`${P}.insp.selectorHint`)" :error="who.selector ? undefined : '!'" @update:model-value="selector(String($event))" />
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McCombobox, McCoords, McInput, McItemPicker, McSelect, McSwitch } from '@/app/ui';
import type { Activator, FieldDef, Pos, Val, Who, With } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import { activeRegistries } from '@/app/core/versions';
import { PREFIX as P } from '../summary';

// One control per field kind. Nothing invalid is emitted: the map is validated whole when it is saved.
// values: the node's other fields (an event of the cutscene its `cutscene` field names)
const props = defineProps<{ field: FieldDef, modelValue: Val | undefined, map: MapData, act: Activator | undefined, flowId: number, values?: With }>();
const emit = defineEmits<{ 'update:modelValue': [value: Val] }>();
const { t } = useI18n();
const value = computed(() => props.modelValue ?? '');
const label = computed(() => t(`${P}.field.${props.field.key}`));
const set = (v: unknown) => emit('update:modelValue', v as Val);
const num = (v: unknown, int: boolean) => { if (typeof v === 'number' && Number.isFinite(v) && v >= (int ? Number.MIN_SAFE_INTEGER : 0) && (!int || Number.isInteger(v))) set(v); };

const zones = computed(() => props.map.zones.map((z) => ({ label: `#${z.id} ${z.name}`, value: z.id })));
const ids = computed(() => props.field.kind === 'zone' ? zones.value
	: props.field.kind === 'cutscene' ? props.map.cutscenes.map((c) => ({ label: `#${c.id} ${c.name}`, value: c.id }))
		: (props.map.flows ?? []).filter((f) => f.id !== props.flowId).map((f) => ({ label: `#${f.id} ${f.name}`, value: f.id })));
const cutsceneEvents = computed(() => (props.map.cutscenes.find((c) => c.id === props.values?.cutscene)?.events ?? []).map((e) => ({ label: `#${e.id} ${e.name} · ${e.t} s`, value: e.id })));
const advancements = computed(() => props.map.advancements.map((a) => ({ label: `#${a.id} ${a.name}`, value: a.id })));
const advancementHint = computed(() => { const a = props.map.advancements.find((x) => x.id === value.value); return a ? t(`${P}.insp.advancementHint.${a.kind}`) : undefined; });
const criteria = computed(() => [{ label: t(`${P}.insp.wholeAdvancement`), value: '' }, ...(props.map.advancements.find((a) => a.id === props.values?.advancement)?.criteria ?? []).map((c) => ({ label: c.name, value: c.name }))]);
const musics = computed(() => [...props.map.sounds.lists.map((l) => ({ label: `#${l.id} ${l.name}`, value: l.id })), ...props.map.sounds.events.filter((e) => e.kind === 'music').map((e) => ({ label: `#${e.id} ${e.path}`, value: e.id }))]);
// A flow sound is a path without a namespace (the schema's rule).
const sounds = computed(() => props.map.sounds.events.filter((e) => !e.path.includes(':') && (!props.field.options || props.field.options.includes(e.kind))).map((e) => e.path));
const flags = computed(() => (props.map.flags ?? []).map((f) => f.name));
const flagHint = computed(() => { const f = (props.map.flags ?? []).find((x) => x.name === value.value); return f ? t(`${P}.insp.flagHint.${f.scope}`) : undefined; });
const effects = computed(() => activeRegistries().mob_effect.map((id) => ({ label: id.replace('minecraft:', ''), value: id })));
const choices = computed(() => (props.field.kind === 'gamemode' ? ['survival', 'creative', 'adventure', 'spectator'] : props.field.options ?? [])
	.map((o) => ({ label: t(`${P}.opt.${props.field.kind === 'gamemode' ? 'gamemode' : props.field.key}.${o}`), value: o })));
const pos = computed(() => (props.modelValue as Pos | undefined) ?? { x: 0, y: 0, z: 0 });

const who = computed(() => (props.modelValue as Who | undefined) ?? { kind: 'activator' as const });
const whoKinds = computed(() => (['activator', 'all', 'nearest', 'zone', 'selector'] as const).map((k) => ({
	label: t(`${P}.who.${k}`), value: k,
	disable: (k === 'activator' && props.act !== undefined && props.act !== 'player') || (k === 'zone' && !props.map.zones.length),
})));
function kind(k: string) {
	if (k === 'zone') set({ kind: 'zone', zone: props.map.zones[0]?.id ?? 1 });
	else if (k === 'selector') set({ kind: 'selector', selector: '@a' });
	else set({ kind: k as 'activator' | 'all' | 'nearest' });
}
const selector = (s: string) => { if (s.trim()) set({ kind: 'selector', selector: s }); };
</script>

<style scoped>
.fl-who, .fl-adv { display: flex; flex-direction: column; gap: 8px; }
.fl-adv a { font-size: 12px; color: var(--accent, inherit); }
</style>
