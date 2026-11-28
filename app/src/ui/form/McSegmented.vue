<script setup lang="ts" generic="V extends string | number">
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui';
import './form.css';

// Exclusive choice, 2 to 4 options. Replaces q-btn-toggle / inline q-option-group type="radio".
defineProps<{ modelValue?: V, options: { label: string, value: V, disable?: boolean }[], disabled?: boolean, ariaLabel?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: V] }>();
// Reka lets a single group be emptied by clicking the active item; a segmented control always has a value.
const onUpdate = (v: unknown) => { if (v !== undefined && v !== '') emit('update:modelValue', v as V); };
</script>

<template>
  <ToggleGroupRoot
    class="mc-seg" type="single" :model-value="modelValue as never" :disabled="disabled" :aria-label="ariaLabel"
    @update:model-value="onUpdate"
  >
    <ToggleGroupItem v-for="o in options" :key="o.value" :value="o.value as never" :disabled="o.disable">{{ o.label }}</ToggleGroupItem>
  </ToggleGroupRoot>
</template>
