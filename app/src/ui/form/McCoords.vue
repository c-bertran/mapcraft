<script setup lang="ts">
import { ref, watch } from 'vue';
import './form.css';
import McField from './McField.vue';
import { formatCoord, parseCoord, type Axis, type Coords } from './coords';

const props = defineProps<{ modelValue: Coords, label?: string, help?: string, disabled?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: Coords] }>();
const axes: Axis[] = ['x', 'y', 'z'];
const text = ref<Record<Axis, string>>({ x: '', y: '', z: '' });
const bad = ref<Record<Axis, boolean>>({ x: false, y: false, z: false });

// The external value wins unless it equals what is being typed (so "-" or "1." are not rewritten mid-typing).
watch(() => props.modelValue, (v) => {
  for (const a of axes) if (parseCoord(text.value[a]) !== v[a]) { text.value[a] = formatCoord(v[a]); bad.value[a] = false; }
}, { immediate: true, deep: true });

function onInput(a: Axis, raw: string): void {
  text.value[a] = raw;
  const n = parseCoord(raw);
  bad.value[a] = n === undefined;
  if (n !== undefined) emit('update:modelValue', { ...props.modelValue, [a]: n });
}
function onBlur(a: Axis): void { // an invalid text falls back to the model value
  text.value[a] = formatCoord(props.modelValue[a]);
  bad.value[a] = false;
}
</script>

<template>
  <McField :label="label" :help="help">
    <div class="xyz" role="group" :aria-label="label">
      <div v-for="a in axes" :key="a" class="mc-input" :class="{ error: bad[a], disabled }">
        <span class="pre">{{ a.toUpperCase() }}</span>
        <input
          :value="text[a]" inputmode="decimal" :disabled="disabled" :aria-label="a.toUpperCase()" :aria-invalid="bad[a] || undefined"
          @input="onInput(a, ($event.target as HTMLInputElement).value)" @blur="onBlur(a)"
        >
      </div>
    </div>
  </McField>
</template>
