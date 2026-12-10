<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { ComboboxAnchor, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxPortal, ComboboxRoot, ComboboxTrigger, ComboboxViewport, ComboboxVirtualizer } from 'reka-ui';
import { gameList, type GameEntry, type Kind } from '@/app/gameData';
import './form.css';
import McField from './McField.vue';
import McIcon from './McIcon.vue';
import ItemTexture from './ItemTexture.vue';
import { filterItems } from './picker';

// The model is the full registry id ("minecraft:iron_ingot"); only registry entries can be picked (no free text).
const props = withDefaults(defineProps<{
  modelValue?: string | null,
  kind?: Kind,
  label?: string, help?: string, error?: string,
  placeholder?: string, emptyLabel?: string,
  disabled?: boolean
}>(), { kind: 'item', emptyLabel: 'No match' });
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const entries = shallowRef<GameEntry[]>([]); // ~1700 entries scanned on each keystroke: no deep proxies
const query = ref('');
watch(() => props.kind, async (k) => { entries.value = await gameList(k); }, { immediate: true });
// Reka v2 keeps the typed text on ComboboxInput's v-model (the root has no searchTerm). Once an entry is
// picked the input shows its id: that text is not a search, so the whole list opens again.
const shown = computed(() => filterItems(entries.value, query.value === props.modelValue ? '' : query.value));
const short = (id: string) => id.slice(id.indexOf(':') + 1);
</script>

<template>
  <McField :label="label" :help="help" :error="error">
    <ComboboxRoot
      :model-value="modelValue ?? undefined" :disabled="disabled" open-on-click ignore-filter
      @update:model-value="emit('update:modelValue', $event as string)"
    >
      <ComboboxAnchor class="mc-input mono" :class="{ error: !!error, disabled }">
        <ItemTexture v-if="modelValue" :id="modelValue" />
        <ComboboxInput v-model="query" :display-value="(v: string) => v ?? ''" :placeholder="placeholder" :aria-label="label" />
        <ComboboxTrigger class="tg" aria-label="open"><McIcon name="expand_more" :size="18" /></ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxPortal>
        <ComboboxContent class="mc-pop pick" position="popper" :side-offset="4">
          <ComboboxViewport class="vp">
            <ComboboxVirtualizer v-slot="{ option }" :options="shown" :text-content="(o: GameEntry) => o.name" :estimate-size="28">
              <ComboboxItem :value="option.id" class="mc-opt">
                <ItemTexture :id="option.id" />
                {{ option.name }}
                <span class="id">{{ short(option.id) }}</span>
                <ComboboxItemIndicator class="chk"><McIcon name="check" :size="16" /></ComboboxItemIndicator>
              </ComboboxItem>
            </ComboboxVirtualizer>
          </ComboboxViewport>
          <div v-if="!shown.length" class="mc-empty">{{ emptyLabel }}</div>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
  </McField>
</template>
