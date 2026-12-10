<script setup lang="ts" generic="V extends string | number">
import { computed, ref } from 'vue';
import { ComboboxAnchor, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxPortal, ComboboxRoot, ComboboxTrigger, ComboboxViewport, ComboboxVirtualizer } from 'reka-ui';
import McField from './McField.vue';
import McIcon from './McIcon.vue';
import './form.css';

type Option = V | { label: string, value: V, disable?: boolean };
const props = defineProps<{ modelValue?: V | null, options: Option[], label?: string, help?: string, error?: string, placeholder?: string, disabled?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: V] }>();
const query = ref('');
const items = computed(() => props.options.map((o) => typeof o === 'object' ? o : { label: String(o), value: o, disable: false }));
const display = (v: V) => items.value.find((item) => item.value === v)?.label ?? String(v ?? '');
// Reka v2 keeps the typed text on ComboboxInput's v-model (the root has no searchTerm). The label of the
// picked value is not a search: the whole list opens again.
const shown = computed(() => {
  const q = query.value === display(props.modelValue as V) ? '' : query.value.toLowerCase();
  return items.value.filter((item) => item.label.toLowerCase().includes(q));
});
</script>

<template>
 <McField :label="label" :help="help" :error="error">
  <ComboboxRoot :model-value="modelValue ?? undefined" :disabled="disabled" open-on-click ignore-filter @update:model-value="emit('update:modelValue', $event as V)">
   <ComboboxAnchor class="mc-input select" :class="{ disabled, error: !!error }">
    <ComboboxInput v-model="query" :display-value="display as never" :placeholder="placeholder" :aria-label="label" />
    <ComboboxTrigger class="tg" aria-label="Open options"><McIcon name="expand_more" :size="18" /></ComboboxTrigger>
   </ComboboxAnchor>
   <ComboboxPortal>
    <ComboboxContent class="mc-pop pick" position="popper" :side-offset="4">
     <ComboboxViewport class="vp">
      <ComboboxVirtualizer v-slot="{ option }" :options="shown" :text-content="(o: typeof items[number]) => o.label" :estimate-size="28">
       <ComboboxItem :value="option.value" :disabled="option.disable" class="mc-opt">{{ option.label }}</ComboboxItem>
      </ComboboxVirtualizer>
     </ComboboxViewport>
    </ComboboxContent>
   </ComboboxPortal>
  </ComboboxRoot>
 </McField>
</template>
