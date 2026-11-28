<script setup lang="ts">
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui';
import './ui.css';

// Panels go in one slot per tab, named by its value. `kind` is a page colour class (k-rec, k-adv...).
defineProps<{
  modelValue: string,
  tabs: { value: string, label: string, icon?: string, kind?: string, dirty?: boolean, closable?: boolean }[],
  closeLabel?: string
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string], close: [value: string] }>();
</script>

<template>
  <TabsRoot :model-value="modelValue" @update:model-value="emit('update:modelValue', String($event))">
    <TabsList class="mc-tabs">
      <TabsTrigger v-for="t in tabs" :key="t.value" :value="t.value" class="mc-tab">
        <span v-if="t.icon" class="ms s16" :class="t.kind" aria-hidden="true">{{ t.icon }}</span>
        {{ t.label }}
        <span v-if="t.dirty" class="dot" />
        <span
          v-if="t.closable" class="ms x" role="button" :aria-label="closeLabel ?? 'Close'"
          @click.stop="emit('close', t.value)" @pointerdown.stop @mousedown.stop
        >close</span>
      </TabsTrigger>
    </TabsList>
    <TabsContent v-for="t in tabs" :key="t.value" :value="t.value">
      <slot :name="t.value" />
    </TabsContent>
  </TabsRoot>
</template>
