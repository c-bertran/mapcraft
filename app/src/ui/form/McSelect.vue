<script setup lang="ts" generic="V extends string | number">
import { computed } from 'vue';
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport
} from 'reka-ui';
import './form.css';
import McField from './McField.vue';
import McIcon from './McIcon.vue';

type Opt = V | { label: string; value: V; disable?: boolean };
const props = defineProps<{
  modelValue?: V | V[] | null;
  options: Opt[];
  label?: string;
  help?: string;
  error?: string;
  placeholder?: string;
  multiple?: boolean;
  disabled?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: V | V[]] }>();

const EMPTY = '__mc_empty__';
const toReka = (v: V) => (v === '' ? EMPTY : v);
const fromReka = (v: unknown) => (v === EMPTY ? '' : v) as V;
const rekaModel = computed(() => {
  const m = props.modelValue;
  if (Array.isArray(m)) return m.map(toReka);
  return m == null || (m === '' && !items.value.some((i) => i.value === '')) ? undefined : toReka(m);
});
function update(v: unknown) {
  emit('update:modelValue', Array.isArray(v) ? v.map(fromReka) : fromReka(v));
}

const items = computed(() =>
  props.options.map((o) => (typeof o === 'object' ? o : { label: String(o), value: o, disable: false }))
);
const shown = computed(() => {
  const m = props.modelValue;
  const vals = Array.isArray(m) ? m : m == null ? [] : [m];
  return vals.map((v) => items.value.find((i) => i.value === v)?.label ?? String(v)).join(', ');
});
</script>

<template>
  <McField :label="label" :help="help" :error="error">
    <SelectRoot
      :model-value="rekaModel as never"
      :multiple="multiple"
      :disabled="disabled"
      @update:model-value="update"
    >
      <SelectTrigger class="mc-input select" :class="{ error: !!error, disabled }" :aria-label="label">
        <SelectValue :placeholder="placeholder">{{ shown }}</SelectValue>
        <McIcon name="expand_more" :size="18" />
      </SelectTrigger>
      <SelectPortal>
        <SelectContent class="mc-pop sel-pop" position="popper" :side-offset="4">
          <SelectViewport class="vp">
            <SelectItem
              v-for="o in items"
              :key="o.value"
              :value="toReka(o.value)"
              :disabled="o.disable"
              class="mc-opt"
            >
              <SelectItemText>{{ o.label }}</SelectItemText>
              <SelectItemIndicator class="chk">
                <McIcon name="check" :size="16" />
              </SelectItemIndicator>
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </McField>
</template>
