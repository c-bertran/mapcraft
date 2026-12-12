<template>
	<McTooltip :text="tip ?? label" :shortcut="shortcut">
		<McButton v-bind="$attrs" :variant="ghost ? 'ghost' : undefined" :size="24" :icon="icon" :aria-label="label" />
	</McTooltip>
</template>

<script setup lang="ts">
import { McButton, McTooltip } from '@/app/ui';

defineOptions({ inheritAttrs: false });
defineProps<{ icon: string, label: string, tip?: string, shortcut?: string, ghost?: boolean }>();
</script>
