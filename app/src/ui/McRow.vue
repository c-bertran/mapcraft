<script setup lang="ts">
import './ui.css';

// 28 px row. `kind` is a page colour class (k-adv...). Click / Enter / Space emit `click`. level 1..3 indents.
const props = defineProps<{
  icon?: string, kind?: string, level?: 1 | 2 | 3, group?: boolean,
  selected?: boolean, dirty?: boolean, dirtyLabel?: string, meta?: string | number
}>();
const emit = defineEmits<{ click: [event: Event] }>();
const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); emit('click', e); } };
</script>

<template>
  <div
    class="mc-row" :class="[props.level && props.level > 1 && `l${props.level}`, { group, sel: selected }]"
    :role="group ? undefined : 'option'" :aria-selected="group ? undefined : !!selected" tabindex="0"
    @click="emit('click', $event)" @keydown="onKey"
  >
    <span v-if="icon" class="ms" :class="kind" aria-hidden="true">{{ icon }}</span>
    <slot />
    <span v-if="dirty" class="dirty" :title="dirtyLabel" role="img" :aria-label="dirtyLabel ?? 'modified'" />
    <span v-else-if="meta !== undefined" class="meta">{{ meta }}</span>
  </div>
</template>
