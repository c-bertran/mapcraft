<script setup lang="ts">
import { SwitchRoot } from 'reka-ui';
import './form.css';

defineProps<{
  modelValue?: boolean;
  label?: string;
  leftLabel?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
</script>

<template>
  <SwitchRoot
    class="mc-switch"
    :class="{ rev: leftLabel }"
    :model-value="!!modelValue"
    :disabled="disabled"
    :aria-label="ariaLabel"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <span class="tr" />
    <slot>{{ label }}</slot>
  </SwitchRoot>
</template>
