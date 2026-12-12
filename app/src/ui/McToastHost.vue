<script setup lang="ts">
import './ui.css';
import McIcon from './form/McIcon.vue';
import { useToast } from './toast';

defineProps<{ closeLabel?: string }>();
const { items, dismiss, runAction } = useToast();
</script>

<template>
  <div class="mc-toasts" aria-live="polite">
    <div
      v-for="t in items"
      :key="t.id"
      class="mc-toast"
      :class="{ err: t.kind === 'error' }"
      :role="t.kind === 'error' ? 'alert' : 'status'"
    >
      <McIcon v-if="t.kind === 'error'" name="error" />
      {{ t.message }}
      <button v-if="t.action" type="button" @click="runAction(t.id)">{{ t.action.label }}</button>
      <button
        v-if="t.kind === 'error'"
        type="button"
        class="x"
        :aria-label="closeLabel ?? 'Close'"
        @click="dismiss(t.id)"
      >
        <McIcon name="close" :size="16" />
      </button>
    </div>
  </div>
</template>
