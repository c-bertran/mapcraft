<script setup lang="ts">
import './form.css';
import McIcon from './McIcon.vue';

defineProps<{ label?: string, help?: string, error?: string, for?: string }>();
</script>

<template>
  <div class="mc-field">
    <label v-if="label" class="mc-label" :for="$props.for">{{ label }}</label>
    <slot />
    <span v-if="error" class="mc-help error" role="alert">
      <McIcon name="error" :size="16" />
      {{ error }}
    </span>
    <span v-else-if="help" class="mc-help">{{ help }}</span>
  </div>
</template>
