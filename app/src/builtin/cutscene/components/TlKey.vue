<template>
	<button type="button" class="tl-key" :class="{ sel }" :style="{ left: `${left}px`, '--c': color }" />
</template>

<script setup lang="ts">
defineProps<{ left: number, color: string, sel: boolean }>();
</script>
