<script setup lang="ts">
import './fields.css';
// A nested predicate: its label, then its fields indented under it. No label: the fields as they are.
defineProps<{ label?: string }>();
</script>
<template>
	<div v-if="label" class="ff-col">
		<span class="ff-gl">{{ label }}</span>
		<div class="ff-sub"><slot /></div>
	</div>
	<div v-else class="ff-col"><slot /></div>
</template>
