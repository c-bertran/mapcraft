<script setup lang="ts">
import { TooltipContent, TooltipPortal, TooltipProvider, TooltipRoot, TooltipTrigger } from 'reka-ui';
import './ui.css';

defineProps<{ text: string, shortcut?: string, side?: 'top' | 'right' | 'bottom' | 'left' }>();
</script>

<template>
  <TooltipProvider :delay-duration="400">
    <TooltipRoot>
      <TooltipTrigger as-child><slot /></TooltipTrigger>
      <TooltipPortal>
        <TooltipContent class="mc-tip" :side="side" :side-offset="6" :collision-padding="{ top: 40 }">
          {{ text }}
          <kbd v-if="shortcut">{{ shortcut }}</kbd>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>
