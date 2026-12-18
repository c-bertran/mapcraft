<template>
	<div class="np-fx">
		<div v-for="(e, i) in modelValue" :key="i" class="np-fx-row">
			<span class="mc-chip">{{ $t(`${P}.type.${e.type}`) }}</span>
			<template v-if="e.type === 'flag'">
				<McSelect :model-value="e.flag" :options="flags(e.flag)" :aria-label="$t(`${P}.flag`)" @update:model-value="set(i, { flag: String($event) })" />
				<McSelect :model-value="e.op" :options="ops" :aria-label="$t(`${P}.op`)" @update:model-value="set(i, { op: $event as 'set' })" />
				<McInput type="number" mono :step="1" :debounce="300" :model-value="e.value" :aria-label="$t(`${P}.value`)" @update:model-value="num(i, $event)" />
			</template>
			<McSelect v-else-if="e.type === 'flow'" class="np-wide" :model-value="e.flow" :options="named(refs.flows, e.flow)" :aria-label="$t(`${P}.type.flow`)" @update:model-value="set(i, { flow: Number($event) })" />
			<McSelect v-else class="np-wide" :model-value="e.cutscene" :options="named(refs.cutscenes, e.cutscene)" :aria-label="$t(`${P}.type.cutscene`)" @update:model-value="set(i, { cutscene: Number($event) })" />
			<McButton variant="ghost" :size="24" icon="close" :aria-label="$t(`${P}.remove`)" @click="emit('update:modelValue', modelValue.filter((_, j) => j !== i))" />
		</div>
		<McSelect :model-value="null" :options="types" :placeholder="$t(`${P}.add`)" :aria-label="$t(`${P}.add`)" @update:model-value="add(String($event) as Effect['type'])" />
	</div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSelect } from '@/app/ui';
import { newEffect, type Effect, type Refs } from '../logic';

const props = defineProps<{ modelValue: Effect[], refs: Refs }>();
const emit = defineEmits<{ 'update:modelValue': [value: Effect[]] }>();
const { t } = useI18n();
const P = 'builtin.npc.main.fx';
const ops = (['set', 'add', 'remove'] as const).map((value) => ({ value, label: t(`${P}.ops.${value}`) }));
const has = { flag: () => props.refs.flags.length, flow: () => props.refs.flows.length, cutscene: () => props.refs.cutscenes.length };
const types = (['flag', 'flow', 'cutscene'] as const).map((value) => ({ value, label: t(`${P}.type.${value}`), disable: !has[value]() }));
const flags = (current: string) => (props.refs.flags.includes(current) ? props.refs.flags : [...props.refs.flags, current]);
const named = (list: { id: number, name: string }[], current: number) => (list.some((x) => x.id === current) ? list : [...list, { id: current, name: '?' }]).map((x) => ({ value: x.id, label: `${x.name} #${x.id}` }));

function set(i: number, patch: Partial<Effect>) {
	emit('update:modelValue', props.modelValue.map((e, j) => (j === i ? { ...e, ...patch } as Effect : e)));
}
const num = (i: number, v: string | number) => {
	const n = Number(v);
	if (v !== '' && Number.isInteger(n)) set(i, { value: n });
};
function add(type: Effect['type']) {
	const e = newEffect(type, props.refs);
	if (e) emit('update:modelValue', [...props.modelValue, e]);
}
</script>

<style scoped>
.np-fx { display: grid; gap: 4px; }
.np-fx-row { display: grid; grid-template-columns: auto minmax(0, 1fr) 72px 72px auto; gap: 4px; align-items: center; }
.np-fx-row .np-wide { grid-column: span 3; }
</style>
