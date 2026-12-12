<script setup lang="ts">
defineProps<{ label?: string }>();
</script>
<template>
	<div v-if="label" class="ff-col">
		<span class="ff-gl">{{ label }}</span>
		<div class="ff-sub"><slot /></div>
	</div>
	<div v-else class="ff-col"><slot /></div>
</template>
