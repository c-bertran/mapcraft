<template>
	<div class="column gap-2">
		<McSelect v-if="field.key === 'disc'" :label="label" :model-value="String(value)" :options="discs" @update:model-value="set($event)" />
		<div v-else-if="field.key === 'outputs'" class="row gap-2 align-center">
			<span class="grow">{{ label }}: {{ value }}</span>
			<McButton v-for="d in [-1, 1]" :key="d" variant="ghost" :size="24" :icon="d < 0 ? 'remove' : 'add'" :disabled="Number(value) + d < (field.min ?? 1) || Number(value) + d > (field.max ?? 1)" :aria-label="$t(`${P}.insp.outputs.${d < 0 ? 'remove' : 'add'}`)" @click="set(Number(value) + d)" />
		</div>
		<McSelect v-else-if="kind in options" :label="label" :model-value="isText ? String(value) : Number(value)" :options="options[kind]" :help="hint" @update:model-value="set($event)" />
		<McCombobox v-else-if="kind in combos" :label="label" :model-value="String(value)" :options="combos[kind]" @update:model-value="set($event)" />
		<McInput v-else-if="kind in inputs" v-bind="inputs[kind]" :label="label" :model-value="kind === 'int' || kind === 'number' ? Number(value) : String(value)" :debounce="300" @update:model-value="input($event)" />
		<McItemPicker v-else-if="kind === 'item' || kind === 'entity'" :label="label" :kind="kind === 'item' ? 'item' : 'entity_type'" :model-value="String(value)" @update:model-value="set($event)" />
		<McCoords v-else-if="kind === 'pos'" :label="label" :model-value="pos" @update:model-value="set($event)" />
		<McSwitch v-else-if="kind === 'bool'" :label="label" :model-value="value === true" @update:model-value="set($event)" />
		<template v-else-if="kind === 'who'">
			<McSelect :label="label" :model-value="who.kind" :options="whoKinds" @update:model-value="setWho(String($event))" />
			<McSelect v-if="who.kind === 'zone'" :label="$t(`${P}.insp.pickZone`)" :model-value="who.zone" :options="options.zone" @update:model-value="set({ kind: 'zone', zone: Number($event) })" />
			<McInput v-if="who.kind === 'selector'" :label="$t(`${P}.insp.selector`)" mono :model-value="who.selector ?? ''" :debounce="300" :help="$t(`${P}.insp.selectorHint`)" :error="who.selector ? undefined : '!'" @update:model-value="setSelector(String($event))" />
		</template>
		<template v-if="kind === 'advancement'">
			<RouterLink v-if="options.advancement.some((a) => a.value === value)" class="fl-link" :to="{ path: '/advancement', query: { id: String(value) } }">{{ $t(`${P}.insp.openAdvancement`) }}</RouterLink>
			<RouterLink class="fl-link" :to="{ path: '/advancement', query: { new: 'detector' } }">{{ $t(`${P}.insp.newDetector`) }}</RouterLink>
		</template>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McCombobox, McCoords, McInput, McItemPicker, McSelect, McSwitch } from '@/app/ui';
import type { Activator, FieldDef, Pos, Val, Who, With } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import { activeRegistries } from '@/app/core/versions';
import { PREFIX as P } from '../summary';

// values: the node's other fields (the events of the cutscene its `cutscene` field names)
const props = defineProps<{ field: FieldDef, modelValue: Val | undefined, map: MapData, act: Activator | undefined, flowId: number, values?: With }>();
const emit = defineEmits<{ 'update:modelValue': [value: Val] }>();
const { t } = useI18n();
const kind = computed(() => props.field.kind);
const value = computed(() => props.modelValue ?? '');
const label = computed(() => t(`${P}.field.${props.field.key}`));
const isText = computed(() => ['criterion', 'flag', 'gamemode', 'select'].includes(kind.value));
const set = (v: unknown) => emit('update:modelValue', v as Val);

const inputs: Record<string, object> = {
	int: { type: 'number', step: 1 },
	number: { type: 'number', min: 0, suffix: 's' },
	text: {},
	command: { mono: true, rows: 4 },
};
const input = (v: unknown) => {
	if (kind.value === 'text' || kind.value === 'command') return set(String(v));
	const int = kind.value === 'int';
	if (typeof v === 'number' && Number.isFinite(v) && (int ? Number.isInteger(v) : v >= 0)) set(v);
};

const listed = (list: { id: number, name: string }[]) => list.map((x) => ({ label: `#${x.id} ${x.name}`, value: x.id }));
const named = (list: string[]) => list.map((x) => ({ label: x, value: x }));
const advancement = computed(() => props.map.advancements.find((a) => a.id === (kind.value === 'advancement' ? value.value : props.values?.advancement)));
const choices = computed(() => (kind.value === 'gamemode' ? ['survival', 'creative', 'adventure', 'spectator'] : props.field.options ?? [])
	.map((o) => ({ label: t(`${P}.opt.${kind.value === 'gamemode' ? 'gamemode' : props.field.key}.${o}`), value: o })));

const options = computed(() => ({
	zone: listed(props.map.zones),
	cutscene: listed(props.map.cutscenes),
	npc: listed(props.map.npcs ?? []),
	flow: listed((props.map.flows ?? []).filter((f) => f.id !== props.flowId)),
	advancement: listed(props.map.advancements),
	cutscene_event: (props.map.cutscenes.find((c) => c.id === props.values?.cutscene)?.events ?? []).map((e) => ({ label: `#${e.id} ${e.name} · ${e.t} s`, value: e.id })),
	criterion: [{ label: t(`${P}.insp.wholeAdvancement`), value: '' }, ...named((advancement.value?.criteria ?? []).map((c) => c.name))],
	music: [
		...listed(props.map.sounds.lists),
		...props.map.sounds.events.filter((e) => e.kind === 'music').map((e) => ({ label: `#${e.id} ${e.path}`, value: e.id })),
	],
	flag: named((props.map.flags ?? []).map((f) => f.name)),
	gamemode: choices.value,
	select: choices.value,
}) as Record<string, { label: string, value: string | number }[]>);

const discs = computed(() => [{ label: t(`${P}.insp.noDisc`), value: '' }, ...named(props.map.sounds.events.filter((e) => e.disc).map((e) => e.path))]); // player.give: none, or a music disc of the map
// A flow sound is a path without a namespace (the schema's rule).
const combos = computed(() => ({
	sound: props.map.sounds.events.filter((e) => !e.path.includes(':') && (!props.field.options || props.field.options.includes(e.kind))).map((e) => e.path),
	effect: activeRegistries().mob_effect.map((id) => ({ label: id.replace('minecraft:', ''), value: id })),
}) as Record<string, (string | { label: string, value: string })[]>);

const hint = computed(() => {
	if (kind.value === 'advancement' && advancement.value) return t(`${P}.insp.advancementHint.${advancement.value.kind}`);
	const scope = kind.value === 'flag' ? (props.map.flags ?? []).find((f) => f.name === value.value)?.scope : undefined;
	return scope ? t(`${P}.insp.flagHint.${scope}`) : undefined;
});
const pos = computed(() => (props.modelValue as Pos | undefined) ?? { x: 0, y: 0, z: 0 });

const who = computed(() => (props.modelValue as Who | undefined) ?? { kind: 'activator' as const });
const whoKinds = computed(() => (['activator', 'all', 'nearest', 'zone', 'selector'] as const).map((k) => ({
	label: t(`${P}.who.${k}`),
	value: k,
	disable: (k === 'activator' && props.act !== undefined && props.act !== 'player') || (k === 'zone' && !props.map.zones.length),
})));

function setWho(k: string) {
	if (k === 'zone') set({ kind: 'zone', zone: props.map.zones[0]?.id ?? 1 });
	else if (k === 'selector') set({ kind: 'selector', selector: '@a' });
	else set({ kind: k as 'activator' | 'all' | 'nearest' });
}

const setSelector = (s: string) => {
	if (s.trim()) set({ kind: 'selector', selector: s });
};
</script>

<style scoped>
.fl-link { font-size: 12px; color: var(--accent, inherit); }
</style>
