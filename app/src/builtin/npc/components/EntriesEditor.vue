<template>
	<div class="ed-insp">
		<McSection v-model:open="open" :title="$t(`${P}.entries`)" :summary="String(npc.entries.length)">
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
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { McButton, McSection, McSelect } from '@/app/ui';
import type { MapData } from '@/app/core/mapFile';
import { lineOptions as optionsOf, move, opt, refsOf, type Cond, type Npc } from '../logic';
import CondEditor from './CondEditor.vue';

const props = defineProps<{ npc: Npc, map: MapData }>();
const emit = defineEmits<{ edit: [fn: (npc: Npc) => void] }>();
const P = 'builtin.npc.main.dlg';
const open = ref(true);
const edit = (fn: (npc: Npc) => void) => emit('edit', fn);
const refs = computed(() => refsOf(props.map));
const lineOptions = computed(() => optionsOf(props.npc));
const setWhen = (o: { when?: Cond }, when?: Cond) => opt(o, 'when', when);
</script>

<style scoped>
.np-card { border: 1px solid var(--border); border-radius: var(--r-control); padding: 6px; margin-bottom: 8px; background: var(--bg-input); display: grid; gap: 6px; }
.np-head { display: flex; align-items: center; gap: 6px; }
</style>
