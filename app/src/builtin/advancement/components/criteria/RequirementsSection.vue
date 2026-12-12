<template>
	<McSection v-model:open="open" :title="$t(`${P}.title`)" :summary="$t(`${P}.${mode}`)">
		<McSegmented :model-value="mode" :options="modes" :aria-label="$t(`${P}.title`)" @update:model-value="setMode($event)" />
		<div class="adv-hint">{{ $t(`${P}.${mode}Hint`) }}</div>
		<template v-if="groups">
			<div v-for="(g, i) in groups" :key="i" class="rq-row">
				<button v-for="n in names" :key="n" type="button" class="rq-chip" :class="{ on: g.includes(n) }" :aria-pressed="g.includes(n)" @click="toggle(i, n)">{{ n }}</button>
			</div>
			<div v-if="missing.length" class="rq-warn">{{ $t(`${P}.unused`, { names: missing.join(', ') }) }}</div>
			<div class="adv-hint">{{ reading }}</div>
			<McButton :size="24" icon="add" :label="$t(`${P}.addGroup`)" @click="set(addGroup(groups, names))" />
		</template>
	</McSection>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McSection, McSegmented } from '@/app/ui';
import type { Advancement } from '@/app/core/mapFile';
import { addGroup, modeOf, toggleIn, unused, withMode, type Mode } from './criteria';

const P = 'builtin.advancement.main.req';
const props = defineProps<{ adv: Advancement }>();
const emit = defineEmits<{ edit: [fn: (a: Advancement) => void] }>();
const { t } = useI18n();
const open = ref(true);
const names = computed(() => props.adv.criteria.map((c) => c.name));
const mode = computed(() => modeOf(props.adv.requirements));
const groups = computed(() => (Array.isArray(props.adv.requirements) ? props.adv.requirements : undefined));
const modes = computed(() => (['all', 'any', 'custom'] as Mode[]).map((value) => ({ value, label: t(`${P}.${value}`) })));
const missing = computed(() => (groups.value ? unused(groups.value, names.value) : []));
// "(a or b) and c"
const reading = computed(() => (groups.value ?? []).map((g) => (g.length > 1 ? `(${g.join(` ${t(`${P}.or`)} `)})` : g[0])).join(` ${t(`${P}.and`)} `));

const set = (r: string[][]) => emit('edit', (a) => { a.requirements = r; });
const setMode = (m: Mode) => emit('edit', (a) => { a.requirements = withMode(a.requirements, m, a.criteria.map((c) => c.name)); });
const toggle = (i: number, n: string) => { if (groups.value) set(toggleIn(groups.value, i, n)); };
</script>

<style scoped>
.adv-hint { font-size: 11.5px; color: var(--text-muted); margin: 4px 0; }
.rq-row { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; padding: 4px; border: 1px solid var(--border); border-radius: var(--r-control); }
.rq-chip { font: inherit; font-size: 11.5px; padding: 0 8px; border-radius: 10px; border: 1px solid var(--border); background: transparent; color: var(--text-muted); cursor: pointer; }
.rq-chip.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.rq-warn { color: var(--warning); font-size: 11.5px; margin-top: 4px; }
</style>
