<script setup lang="ts">
import { DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui';
import './ui.css';
import McButton from './form/McButton.vue';

// v-model:open. Slots: default (body), footer (buttons). For creating or choosing, not for "are you sure?".
defineProps<{ title: string, description?: string, closeLabel?: string }>();
const open = defineModel<boolean>('open', { default: false });
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="mc-dialog-scrim" />
      <DialogContent class="mc-dialog" :aria-describedby="description ? undefined : ''">
        <header>
          <DialogTitle as="h4">{{ title }}</DialogTitle>
          <DialogClose as-child><McButton variant="ghost" :size="24" icon="close" :aria-label="closeLabel ?? 'Close'" /></DialogClose>
        </header>
        <div class="body">
          <DialogDescription v-if="description">{{ description }}</DialogDescription>
          <slot />
        </div>
        <footer v-if="$slots.footer"><slot name="footer" /></footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
