<script setup lang="ts">
import { computed } from 'vue';
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuRoot,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from 'reka-ui';
import './ui.css';

interface MenuItem {
  id?: string;
  label?: string;
  icon?: string;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  separator?: boolean;
}

const props = defineProps<{ items: MenuItem[]; type?: 'context' | 'dropdown' }>();
const emit = defineEmits<{ select: [id: string] }>();

const parts = computed(() =>
  props.type === 'dropdown'
    ? {
        Root: DropdownMenuRoot,
        Trigger: DropdownMenuTrigger,
        Portal: DropdownMenuPortal,
        Content: DropdownMenuContent,
        Separator: DropdownMenuSeparator,
        Item: DropdownMenuItem,
        content: { sideOffset: 4, align: 'start' }
      }
    : {
        Root: ContextMenuRoot,
        Trigger: ContextMenuTrigger,
        Portal: ContextMenuPortal,
        Content: ContextMenuContent,
        Separator: ContextMenuSeparator,
        Item: ContextMenuItem,
        content: {}
      }
);
</script>

<template>
  <component :is="parts.Root">
    <component :is="parts.Trigger" as-child><slot /></component>
    <component :is="parts.Portal">
      <component :is="parts.Content" class="mc-pop" v-bind="parts.content">
        <template v-for="(it, i) in items" :key="it.id ?? i">
          <component :is="parts.Separator" v-if="it.separator" class="mc-sep" />
          <component
            :is="parts.Item"
            v-else
            class="mc-opt"
            :class="{ danger: it.danger }"
            :disabled="it.disabled"
            @select="emit('select', it.id!)"
          >
            <span v-if="it.icon" class="ms" aria-hidden="true">{{ it.icon }}</span>
            {{ it.label }}
            <kbd v-if="it.shortcut">{{ it.shortcut }}</kbd>
          </component>
        </template>
      </component>
    </component>
  </component>
</template>
