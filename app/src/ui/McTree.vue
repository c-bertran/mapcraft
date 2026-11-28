<script setup lang="ts">
import { TreeItem, TreeRoot } from 'reka-ui';
import './ui.css';

// Reka Tree is alpha. Single selection; v-model is the selected node, v-model:expanded the open ids.
// Nodes with children render as group rows (chevron), leaves use `icon`/`kind` (page colour class).
export interface TreeNode { id: string, label: string, icon?: string, kind?: string, dirty?: boolean, meta?: string | number, children?: TreeNode[] }
defineProps<{ items: TreeNode[] }>();
const selected = defineModel<TreeNode>();
const expanded = defineModel<string[]>('expanded', { default: () => [] });
</script>

<template>
  <TreeRoot
    v-slot="{ flattenItems }" v-model="selected as TreeNode" v-model:expanded="expanded"
    class="mc-list" :items="items" :get-key="(n: TreeNode) => n.id" :get-children="(n: TreeNode) => n.children"
  >
    <TreeItem
      v-for="it in flattenItems" :key="it._id" v-slot="{ isExpanded }" v-bind="it.bind" as="div" class="mc-row"
      :class="{ group: !!it.value.children }" :style="{ paddingLeft: `${8 + (it.level - 1) * 18}px` }"
    >
      <span v-if="it.value.children" class="ms" aria-hidden="true">{{ isExpanded ? 'expand_more' : 'chevron_right' }}</span>
      <span v-else-if="it.value.icon" class="ms" :class="it.value.kind" aria-hidden="true">{{ it.value.icon }}</span>
      {{ it.value.label }}
      <span v-if="it.value.dirty" class="dirty" />
      <span v-else-if="it.value.meta !== undefined" class="meta">{{ it.value.meta }}</span>
    </TreeItem>
  </TreeRoot>
</template>
