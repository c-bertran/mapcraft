<script setup lang="ts">
import './form.css';
import McIcon from './McIcon.vue';

// Icon-only (icon, no label, no default slot) needs ariaLabel.
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'generate',
  size?: 32 | 24,
  icon?: string,
  label?: string,
  ariaLabel?: string,
  loading?: boolean,
  disabled?: boolean,
  type?: 'button' | 'submit'
}>(), { variant: 'secondary', size: 32, type: 'button' });
const slots = defineSlots<{ default?: () => unknown }>();
const iconOnly = () => !!props.icon && !props.label && !slots.default;
</script>

<template>
  <button
    :type="type"
    class="mc-btn"
    :class="[variant !== 'secondary' && variant, { sm: size === 24, icon: iconOnly() }]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    :aria-label="ariaLabel"
  >
    <span v-if="loading" class="spin" aria-hidden="true" />
    <McIcon v-else-if="icon" :name="icon" />
    <slot>{{ label }}</slot>
  </button>
</template>
