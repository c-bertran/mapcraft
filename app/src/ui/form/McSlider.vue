<script setup lang="ts">
import { computed } from 'vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';
import './form.css';
import McField from './McField.vue';

const props = withDefaults(
  defineProps<{
    modelValue: number;
    min?: number;
    max?: number;
    step?: number;
    label?: string;
    help?: string;
    disabled?: boolean;
  }>(),
  { min: 0, max: 100, step: 1 }
);
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
const shown = computed(() => props.modelValue.toFixed(props.step.toString().split('.')[1]?.length ?? 0));
</script>

<template>
  <McField :label="label" :help="help">
    <div class="mc-slider">
      <SliderRoot
        class="root"
        :model-value="[modelValue]"
        :min="min"
        :max="max"
        :step="step"
        :disabled="disabled"
        @update:model-value="(v) => v?.[0] !== undefined && emit('update:modelValue', v[0])"
      >
        <SliderTrack class="tr">
          <SliderRange class="rg" />
        </SliderTrack>
        <SliderThumb class="th" :aria-label="label" />
      </SliderRoot>
      <span class="v">{{ shown }}</span>
    </div>
  </McField>
</template>
