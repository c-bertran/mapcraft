<script setup lang="ts">
import { SplitterGroup } from 'reka-ui';
import './ui.css';

defineProps<{ direction: 'horizontal' | 'vertical', autoSaveId?: string }>();
</script>

<template>
  <SplitterGroup class="mc-split" :direction="direction" :auto-save-id="autoSaveId">
    <slot />
  </SplitterGroup>
</template>
