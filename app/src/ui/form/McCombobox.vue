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
const shown = computed(() => items.value.filter((item) => item.label.toLowerCase().includes(query.value.toLowerCase())));
const display = (v: V) => items.value.find((item) => item.value === v)?.label ?? String(v ?? '');
</script>

<template>
 <McField :label="label" :help="help" :error="error">
  <ComboboxRoot v-model:search-term="query" :model-value="modelValue ?? undefined" :disabled="disabled" open-on-click @update:model-value="emit('update:modelValue', $event as V)">
   <ComboboxAnchor class="mc-input select" :class="{ disabled, error: !!error }">
    <ComboboxInput :display-value="display as never" :placeholder="placeholder" :aria-label="label" />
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
