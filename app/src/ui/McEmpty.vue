<script setup lang="ts">
import './ui.css';
import McIcon from './form/McIcon.vue';

// Slots: default (description), action (button).
defineProps<{ icon?: string, title: string }>();
</script>

<template>
  <div class="mc-empty block">
    <McIcon v-if="icon" :name="icon" />
    <b>{{ title }}</b>
    <p v-if="$slots.default"><slot /></p>
    <slot name="action" />
  </div>
</template>
