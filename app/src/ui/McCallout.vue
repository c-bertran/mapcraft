<script setup lang="ts">
import './ui.css';
import McIcon from './form/McIcon.vue';

// Replaces q-banner. `icon` overrides the default of the variant.
const props = withDefaults(defineProps<{ variant?: 'info' | 'warn' | 'danger', title?: string, icon?: string }>(), { variant: 'info' });
const defaultIcon = { info: 'info', warn: 'sync_problem', danger: 'error' } as const;
</script>

<template>
  <div class="mc-callout" :class="variant" :role="variant === 'danger' ? 'alert' : 'status'">
    <McIcon :name="props.icon ?? defaultIcon[props.variant]" />
    <div><b v-if="title">{{ title }}</b><p><slot /></p></div>
  </div>
</template>
