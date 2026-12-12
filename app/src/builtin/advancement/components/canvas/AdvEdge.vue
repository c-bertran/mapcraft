<template>
	<!-- The game's line: black outline under a white line, horizontal - vertical - horizontal. -->
	<path :d="d" class="ae-out" />
	<path :d="d" class="ae-line" />
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ sourceX: number, sourceY: number, targetX: number, targetY: number }>();
const d = computed(() => {
	const mid = Math.round((props.sourceX + props.targetX) / 2);
	return `M${props.sourceX},${props.sourceY} H${mid} V${props.targetY} H${props.targetX}`;
});
</script>

<style scoped>
path { fill: none; stroke-linejoin: miter; pointer-events: none; }
.ae-out { stroke: #000; stroke-width: 5; }
.ae-line { stroke: #fff; stroke-width: 3; }
</style>
