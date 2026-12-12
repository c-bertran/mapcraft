<template>
	<div class="cs-pad">
		<McInput v-model="cutscene.name" :label="s('name')" />
		<McInput v-model="cutscene.description" :label="s('description')" :rows="2" />
		<div>
			<div class="mc-label mb-1">{{ s('duration') }}</div>
			<div>{{ s('durationValue', { s: Number(duration.toFixed(2)), ticks: Math.round(duration * 20) }) }} <span class="ed-hint">({{ s('durationHint') }})</span></div>
		</div>
		<div>
			<div class="mc-label mb-1">{{ s('endTitle') }}</div>
			<McSegmented :model-value="cutscene.end.mode" :options="s.options(['origin', 'last', 'point'])" :aria-label="s('endTitle')" @update:model-value="setEnd" />
		</div>
		<div v-if="cutscene.end.mode === 'point'">
			<div class="cs-cols">
				<McInput v-for="axis in ['x', 'y', 'z'] as const" :key="axis" v-model.number="cutscene.end[axis]" type="number" :step="0.1" :prefix="axis" />
			</div>
			<div class="cs-cols mt-1" style="--n:2">
				<McInput v-model.number="cutscene.end.rx" type="number" :step="0.1" prefix="yaw" />
				<McInput v-model.number="cutscene.end.ry" type="number" :step="0.1" prefix="pitch" />
			</div>
			<div class="ed-hint">{{ s('pointHint') }}</div>
		</div>
		<div class="cs-sep" />
		<div v-for="c in commands" :key="c.label">
			<div class="mc-label mb-1">{{ c.label }}</div>
			<div class="cs-line">
				<McInput class="grow" :model-value="c.command" mono readonly />
				<IconBtn icon="content_copy" :label="s('copy')" @click="$emit('copy', c.command)" />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McInput, McSegmented } from '@/app/ui';
import { useSeq, type Cutscene } from '../interface';
import IconBtn from './IconBtn.vue';

const props = defineProps<{ cutscene: Cutscene }>();
defineEmits<{ copy: [command: string] }>();
const s = useSeq();
const duration = computed(() => Math.max(0, ...props.cutscene.camera.keys.map((k) => k.t)));
const commands = computed(() => [
	{ label: s('playCommand'), command: `function mapcraft:cutscene/play {id:${props.cutscene.id}}` },
	{ label: s('stopCommand'), command: 'function mapcraft:cutscene/stop' },
]);

function setEnd(value: string) {
	const mode = value as 'origin' | 'last' | 'point';
	if (mode === props.cutscene.end.mode) return;
	const k = props.cutscene.camera.keys[0];
	props.cutscene.end = mode === 'point'
		? { mode, x: k?.x ?? 0, y: Number(((k?.y ?? 1.62) - 1.62).toFixed(2)), z: k?.z ?? 0, rx: k?.rx ?? 0, ry: 0 }
		: { mode };
}
</script>
