<script setup lang="ts">
import { computed, onBeforeUnmount, useId } from 'vue';
import './form.css';
import McField from './McField.vue';

// Quasar mapping: v-model(.number) -> type="number"; hint -> help; rules/bottom-slots -> error string.
const props = defineProps<{
  modelValue?: string | number | null,
  type?: 'text' | 'number',
  label?: string, help?: string, error?: string,
  mono?: boolean, prefix?: string, suffix?: string,
  placeholder?: string, min?: number, max?: number, step?: number,
  rows?: number, // textarea when set
  readonly?: boolean, disabled?: boolean,
  debounce?: number
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>();
const id = useId();
let timer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(timer));

const value = computed(() => props.modelValue ?? '');
function onInput(e: Event): void {
  const raw = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  // number: an empty/unparsable field emits the raw string (like q-input) instead of NaN
  const out = props.type === 'number' && raw.trim() !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
  clearTimeout(timer);
  if (props.debounce) timer = setTimeout(() => emit('update:modelValue', out), props.debounce);
  else emit('update:modelValue', out);
}
</script>

<template>
  <McField :label="label" :help="help" :error="error" :for="id">
    <div class="mc-input" :class="{ mono, error: !!error, disabled, area: !!rows }">
      <span v-if="prefix" class="pre">{{ prefix }}</span>
      <textarea
        v-if="rows" :id="id" :rows="rows" :value="value" :placeholder="placeholder" :readonly="readonly" :disabled="disabled"
        :aria-invalid="!!error || undefined" @input="onInput"
      />
      <input
        v-else :id="id" :type="type ?? 'text'" :value="value" :placeholder="placeholder" :readonly="readonly" :disabled="disabled"
        :min="min" :max="max" :step="step" :aria-invalid="!!error || undefined" @input="onInput"
      >
      <span v-if="suffix" class="suf">{{ suffix }}</span>
    </div>
  </McField>
</template>
