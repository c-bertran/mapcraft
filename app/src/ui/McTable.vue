<script setup lang="ts" generic="R extends Record<string, unknown>">
import './ui.css';

// Cell content: slot `cell-<key>` ({ row }), else row[key]. `num` columns are mono tabular.
defineProps<{
  columns: { key: string, label: string, num?: boolean }[],
  rows: R[],
  rowKey: keyof R & string,
  selected?: unknown
}>();
const emit = defineEmits<{ select: [row: R] }>();
</script>

<template>
  <div class="tbl-scroll">
    <table class="mc-table">
      <thead><tr><th v-for="c in columns" :key="c.key">{{ c.label }}</th></tr></thead>
      <tbody>
        <tr v-for="r in rows" :key="String(r[rowKey])" :class="{ sel: r[rowKey] === selected }" @click="emit('select', r)">
          <td v-for="c in columns" :key="c.key" :class="{ num: c.num }">
            <slot :name="`cell-${c.key}`" :row="r">{{ r[c.key] }}</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
