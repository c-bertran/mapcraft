<script setup lang="ts">
import { ContextMenuContent, ContextMenuItem, ContextMenuPortal, ContextMenuRoot, ContextMenuSeparator, ContextMenuTrigger } from 'reka-ui';
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuSeparator, DropdownMenuTrigger } from 'reka-ui';
import './ui.css';

// The default slot is the trigger: right-click (context) or click (dropdown). Sub-menus / checkbox items are not covered.
export interface MenuItem { id?: string, label?: string, icon?: string, shortcut?: string, danger?: boolean, disabled?: boolean, separator?: boolean }
defineProps<{ items: MenuItem[], type?: 'context' | 'dropdown' }>();
const emit = defineEmits<{ select: [id: string] }>();
</script>

<template>
  <ContextMenuRoot v-if="type !== 'dropdown'">
    <ContextMenuTrigger as-child><slot /></ContextMenuTrigger>
    <ContextMenuPortal>
      <ContextMenuContent class="mc-pop">
        <template v-for="(it, i) in items" :key="it.id ?? i">
          <ContextMenuSeparator v-if="it.separator" class="mc-sep" />
          <ContextMenuItem v-else class="mc-opt" :class="{ danger: it.danger }" :disabled="it.disabled" @select="emit('select', it.id!)">
            <span v-if="it.icon" class="ms" aria-hidden="true">{{ it.icon }}</span>{{ it.label }}<kbd v-if="it.shortcut">{{ it.shortcut }}</kbd>
          </ContextMenuItem>
        </template>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
  <DropdownMenuRoot v-else>
    <DropdownMenuTrigger as-child><slot /></DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="mc-pop" :side-offset="4" align="start">
        <template v-for="(it, i) in items" :key="it.id ?? i">
          <DropdownMenuSeparator v-if="it.separator" class="mc-sep" />
          <DropdownMenuItem v-else class="mc-opt" :class="{ danger: it.danger }" :disabled="it.disabled" @select="emit('select', it.id!)">
            <span v-if="it.icon" class="ms" aria-hidden="true">{{ it.icon }}</span>{{ it.label }}<kbd v-if="it.shortcut">{{ it.shortcut }}</kbd>
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
