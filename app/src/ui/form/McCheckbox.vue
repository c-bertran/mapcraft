<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui';
import './form.css';

// Quasar q-checkbox: left-label -> leftLabel; toggle-indeterminate has no equivalent ('indeterminate' is set by the parent).
defineProps<{ modelValue?: boolean | 'indeterminate', label?: string, leftLabel?: boolean, disabled?: boolean, ariaLabel?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean | 'indeterminate'] }>();
</script>

<template>
  <CheckboxRoot
    class="mc-check" :class="{ rev: leftLabel }" :model-value="modelValue ?? false" :disabled="disabled" :aria-label="ariaLabel"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <i><CheckboxIndicator>{{ modelValue === 'indeterminate' ? '–' : '✓' }}</CheckboxIndicator></i>
    <slot>{{ label }}</slot>
  </CheckboxRoot>
</template>
