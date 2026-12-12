<template>
	<div class="tl-row" :class="{ 'tl-group': group }">
		<div v-if="group" class="tl-name">
			<span>{{ group }}</span>
			<span><slot name="add" /></span>
		</div>
		<slot v-else name="name" />
		<div class="tl-lane">
			<div v-if="!group" class="tl-after" />
			<slot />
		</div>
	</div>
</template>

<script setup lang="ts">
defineProps<{ group?: string }>();
</script>
