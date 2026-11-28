<script setup lang="ts">
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui';
import './ui.css';

// Collapsed: the trigger shows `summary`. Open state is v-model:open (uncontrolled when unbound).
defineProps<{ title: string, summary?: string }>();
const open = defineModel<boolean>('open', { default: false });
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="mc-section">
    <CollapsibleTrigger>
      <span class="ms" aria-hidden="true">chevron_right</span>{{ title }}<span v-if="summary" class="sum">{{ summary }}</span>
    </CollapsibleTrigger>
    <CollapsibleContent class="body"><slot /></CollapsibleContent>
  </CollapsibleRoot>
</template>
