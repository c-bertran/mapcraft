<template>
	<div class="cs-bar">
		<span class="cs-title">{{ cutscene.name }}</span>
		<span class="cs-chip">#{{ cutscene.id }}</span>
		<span class="cs-vsep" />
		<McTooltip :text="$t('builtin.cutscene.seq.first')"><McButton :size="24" icon="skip_previous" :aria-label="$t('builtin.cutscene.seq.first')" @click="$emit('first')" /></McTooltip>
		<McTooltip :text="$t(playing ? 'builtin.cutscene.seq.pause' : 'builtin.cutscene.seq.play')">
			<McButton :size="24" :icon="playing ? 'pause' : 'play_arrow'" :aria-label="$t(playing ? 'builtin.cutscene.seq.pause' : 'builtin.cutscene.seq.play')" @click="$emit('play')" />
		</McTooltip>
		<span class="cs-time">{{ fmt(time) }} / {{ fmt(duration) }} s</span>
		<McTooltip :text="$t('builtin.cutscene.seq.playGameHint')">
			<McButton variant="primary" :size="24" icon="sports_esports" :label="$t('builtin.cutscene.seq.playGame')" @click="$emit('copy', false)" />
		</McTooltip>
		<McTooltip :text="$t('builtin.cutscene.seq.playFromHint')">
			<McButton :size="24" icon="skip_next" :aria-label="$t('builtin.cutscene.seq.playFrom')" @click="$emit('copy', true)" />
		</McTooltip>
		<span class="cs-vsep" />
		<McTooltip :text="$t('builtin.cutscene.seq.undo')" shortcut="Ctrl+Z"><McButton variant="ghost" :size="24" icon="undo" :aria-label="$t('builtin.cutscene.seq.undo')" @click="$emit('undo')" /></McTooltip>
		<McTooltip :text="$t('builtin.cutscene.seq.redo')" shortcut="Ctrl+Y"><McButton variant="ghost" :size="24" icon="redo" :aria-label="$t('builtin.cutscene.seq.redo')" @click="$emit('redo')" /></McTooltip>
		<span class="cs-vsep" />
		<McTooltip :text="$t('builtin.cutscene.seq.addKeyHint')" shortcut="K">
			<McButton :size="24" icon="add" :label="$t('builtin.cutscene.seq.addKey')" @click="$emit('addKey')" />
		</McTooltip>
		<span class="cs-grow" />
		<McTooltip :text="$t('builtin.cutscene.seq.zoomOut')"><McButton variant="ghost" :size="24" icon="remove" :aria-label="$t('builtin.cutscene.seq.zoomOut')" @click="setZoom(zoom / 1.25)" /></McTooltip>
		<McTooltip :text="$t('builtin.cutscene.seq.zoomIn')"><McButton variant="ghost" :size="24" icon="add" :aria-label="$t('builtin.cutscene.seq.zoomIn')" @click="setZoom(zoom * 1.25)" /></McTooltip>
		<McButton :size="24" icon="accessibility_new" :label="$t('builtin.cutscene.seq.rigs')" @click="$emit('rigs')" />
		<McButton :size="24" icon="tune" :label="$t('builtin.cutscene.seq.options')" @click="$emit('options')" />
	</div>
</template>

<script setup lang="ts">
import { McButton, McTooltip } from '@/app/ui';
import type { Cutscene } from '../interface';
import { clamp } from '../timeline';

defineProps<{ cutscene: Cutscene, playing: boolean, zoom: number, time: number, duration: number }>();
const emit = defineEmits<{ play: [], first: [], copy: [fromPlayhead: boolean], addKey: [], undo: [], redo: [], options: [], rigs: [], zoom: [value: number] }>();
const fmt = (t: number) => String(Number(t.toFixed(2)));
const setZoom = (value: number) => emit('zoom', clamp(value, 20, 300));
</script>

<style scoped>
.cs-bar{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;background:var(--bg-panel);border-bottom:1px solid var(--border);flex-wrap:wrap}
.cs-title{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px}
.cs-chip{font-size:var(--fs-cap);padding:1px 6px;border-radius:var(--r-chip);background:var(--bg-sunken);border:1px solid var(--border);color:var(--text-muted)}
.cs-vsep{width:1px;height:20px;background:var(--border)}
.cs-time{font:var(--fs-sm) var(--font-mono);min-width:96px;color:var(--text-muted)}
.cs-grow{flex:1}
</style>
