<template>
	<div class="np-cond">
		<template v-if="modelValue">
			<McSelect :model-value="modelValue.flag" :options="flags" :aria-label="$t(`${P}.flag`)" @update:model-value="set({ flag: String($event) })" />
			<McSelect :model-value="modelValue.op" :options="ops" :aria-label="$t(`${P}.op`)" @update:model-value="set({ op: $event as Cond['op'] })" />
			<McInput type="number" mono :step="1" :debounce="300" :model-value="modelValue.value" :aria-label="$t(`${P}.value`)" @update:model-value="num($event)" />
			<McButton variant="ghost" :size="24" icon="close" :aria-label="$t(`${P}.removeCond`)" @click="emit('update:modelValue', undefined)" />
		</template>
		<McButton v-else :size="24" icon="rule" :label="$t(`${P}.addCond`)" :disabled="!refs.flags.length" :title="refs.flags.length ? undefined : $t(`${P}.noFlags`)" @click="emit('update:modelValue', { flag: refs.flags[0], op: 'eq', value: 1 })" />
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSelect } from '@/app/ui';
import type { Cond, Refs } from '../logic';

const props = defineProps<{ modelValue?: Cond, refs: Refs }>();
const emit = defineEmits<{ 'update:modelValue': [value: Cond | undefined] }>();
const { t } = useI18n();
const P = 'builtin.npc.main.cond';
const OPS = ['eq', 'ne', 'lt', 'le', 'gt', 'ge'] as const;
const ops = OPS.map((value) => ({ value, label: t(`${P}.ops.${value}`) }));
// A condition on a flag that no longer exists stays selectable so it can be seen and fixed.
const flags = computed(() => [...new Set([...props.refs.flags, ...(props.modelValue ? [props.modelValue.flag] : [])])]);
const set = (patch: Partial<Cond>) => emit('update:modelValue', { ...props.modelValue!, ...patch });
const num = (v: string | number) => {
	const n = Number(v);
	if (v !== '' && Number.isInteger(n)) set({ value: n });
};
</script>

<style scoped>
.np-cond { display: grid; grid-template-columns: minmax(0, 1fr) 72px 72px auto; gap: 4px; align-items: center; }
.np-cond > .mc-btn:only-child { grid-column: 1 / -1; justify-self: start; }
</style>
