<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McSection, McSegmented } from '@/app/ui';
import type { Advancement } from '@/app/core/mapFile';
import { addGroup, modeOf, toggleIn, unused, withMode, type Mode } from './criteria';

const props = defineProps<{ adv: Advancement }>();
const emit = defineEmits<{ edit: [fn: (a: Advancement) => void] }>();
const { t } = useI18n();
const p = (key: string, params: Record<string, unknown> = {}) => t(`builtin.advancement.main.req.${key}`, params);
const open = ref(true);
const names = computed(() => props.adv.criteria.map((c) => c.name));
const mode = computed(() => modeOf(props.adv.requirements));
const groups = computed(() => (Array.isArray(props.adv.requirements) ? props.adv.requirements : undefined));
const modes = computed(() => (['all', 'any', 'custom'] as Mode[]).map((value) => ({ value, label: p(value) })));
const missing = computed(() => (groups.value ? unused(groups.value, names.value) : []));
const reading = computed(() => (groups.value ?? []).map((g) => (g.length > 1 ? `(${g.join(` ${p('or')} `)})` : g[0])).join(` ${p('and')} `));

const set = (r: string[][]) => emit('edit', (a) => {
	a.requirements = r;
});

const setMode = (m: Mode) => emit('edit', (a) => {
	a.requirements = withMode(a.requirements, m, a.criteria.map((c) => c.name));
});
</script>
<template>
	<McSection v-model:open="open" :title="p('title')" :summary="p(mode)">
		<McSegmented :model-value="mode" :options="modes" :aria-label="p('title')" @update:model-value="setMode($event)" />
		<div class="ed-hint">{{ p(`${mode}Hint`) }}</div>
		<template v-if="groups">
			<div v-for="(g, i) in groups" :key="i" class="rq-row">
				<button v-for="n in names" :key="n" type="button" class="rq-chip" :class="{ on: g.includes(n) }" :aria-pressed="g.includes(n)" @click="set(toggleIn(groups, i, n))">{{ n }}</button>
			</div>
			<div v-if="missing.length" class="ed-warn mt-1">{{ p('unused', { names: missing.join(', ') }) }}</div>
			<div class="ed-hint">{{ reading }}</div>
			<McButton :size="24" icon="add" :label="p('addGroup')" @click="set(addGroup(groups, names))" />
		</template>
	</McSection>
</template>

<style scoped>
.rq-row { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; padding: 4px; border: 1px solid var(--border); border-radius: var(--r-control); }
.rq-chip { font: inherit; font-size: 11.5px; padding: 0 8px; border-radius: 10px; border: 1px solid var(--border); background: transparent; color: var(--text-muted); cursor: pointer; }
.rq-chip.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
</style>
