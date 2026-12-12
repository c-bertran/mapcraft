<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ sourceX: number, sourceY: number, targetX: number, targetY: number, data: { layer: 'out' | 'line' } }>();
const d = computed(() => {
	const mid = Math.round((props.sourceX + props.targetX) / 2);
	return `M${props.sourceX},${props.sourceY} H${mid} V${props.targetY} H${props.targetX}`;
});
</script>
<template>
	<path :d="d" :class="data.layer" />
</template>

<style scoped>
path { fill: none; stroke-linejoin: miter; pointer-events: none; }
.out { stroke: #000; stroke-width: 5; }
.line { stroke: #fff; stroke-width: 3; }
</style>
