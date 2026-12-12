<template>
	<McButton variant="ghost" :size="24" :icon="icon" :aria-label="label" :title="label" />
</template>

<script setup lang="ts">
import { McButton } from '@/app/ui';

defineProps<{ icon: string, label: string }>();
</script>
