<template>
	<div class="fl-probs">
		<div class="fl-probs-head">{{ $t(`${P}.problems.title`) }} <span class="fl-muted">{{ list.length }}</span></div>
		<div v-for="(p, i) in list" :key="i" class="fl-prob">
			<span class="mc-chip" :class="p.level === 'error' ? 'err' : 'once'">{{ $t(`${P}.problems.${p.level}`) }}</span>
			<span class="fl-what"><b>{{ name(p.flow) }}</b>{{ p.node ? ` › n${p.node}` : '' }} — {{ $t(`${P}.problem.${p.code}`, { ...p.params }) }}</span>
			<McButton :size="24" :label="$t(`${P}.problems.open`)" @click="$emit('open', p.flow, p.node)" />
		</div>
		<div v-if="!list.length" class="fl-muted fl-none">{{ $t(`${P}.problems.none`) }}</div>
	</div>
</template>

<script setup lang="ts">
import { McButton } from '@/app/ui';
import type { Problem } from '@/app/core/flow/check';
import { PREFIX as P } from '../summary';

const props = defineProps<{ list: Problem[], names: Map<number, string> }>();
defineEmits<{ open: [flow: number, node?: number] }>();
const name = (id: number) => `#${id} ${props.names.get(id) ?? ''}`.trim();
</script>

<style scoped>
.fl-probs { max-height: 120px; overflow: auto; background: var(--bg-panel); border-top: 1px solid var(--border); }
.fl-probs-head { position: sticky; top: 0; background: var(--bg-panel); padding: 4px 10px; font-size: var(--fs-sm); font-weight: 600; border-bottom: 1px solid var(--border); }
.fl-prob { display: flex; align-items: center; gap: 8px; padding: 2px 10px; font-size: var(--fs-sm); }
.fl-what { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fl-muted { color: var(--text-muted); font-size: 11.5px; }
.fl-none { padding: 6px 10px; }
.mc-chip.err { background: var(--danger-soft); color: var(--danger); border-color: transparent; }
</style>
