<script setup lang="ts">
import { TooltipContent, TooltipPortal, TooltipProvider, TooltipRoot, TooltipTrigger } from 'reka-ui';
import './ui.css';

// The default slot is the trigger (one element).
defineProps<{ text: string, shortcut?: string, side?: 'top' | 'right' | 'bottom' | 'left' }>();
</script>

<template>
  <TooltipProvider :delay-duration="400">
    <TooltipRoot>
      <TooltipTrigger as-child><slot /></TooltipTrigger>
      <TooltipPortal>
        <!-- The custom title bar stays above everything (z-index): keep tips out of it, flipping them below when needed. -->
        <TooltipContent class="mc-tip" :side="side" :side-offset="6" :collision-padding="{ top: 40 }">{{ text }}<kbd v-if="shortcut">{{ shortcut }}</kbd></TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>
