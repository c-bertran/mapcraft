<template>
	<div class="version">
		<strong>{{ $t('components.options.minecraftVersion.supported') }}</strong>
		<span>Minecraft Java {{ version }}</span>
		<small>{{ $t('components.options.minecraftVersion.help') }}</small>
	</div>
</template>

<script setup lang="ts">
import registries from '@/app/core/data/registries.json';
const version = registries.version;
</script>

<style scoped>
.version { display: flex; flex-direction: column; gap: 4px; }
.version small { color: var(--text-muted); }
</style>
