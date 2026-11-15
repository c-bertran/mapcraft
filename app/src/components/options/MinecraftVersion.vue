<template>
	<q-input :model-value="version" label="Minecraft version" readonly />
</template>

<script setup lang="ts">
import registries from '@/app/core/data/registries.json';
const version = registries.version;
</script>
