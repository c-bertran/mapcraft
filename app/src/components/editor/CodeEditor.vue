<template>
  <div ref="host" class="code-editor"></div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { tags as t } from '@lezer/highlight';
import { mcfunction } from './mcfunction';

const props = defineProps<{ modelValue: string; disabled?: boolean; label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string]; save: [] }>();
const host = ref<HTMLElement>();
const access = new Compartment(); // read-only while disabled
let view: EditorView | undefined;
const accessExtension = (disabled = false) => [EditorState.readOnly.of(disabled), EditorView.editable.of(!disabled)];
const highlight = HighlightStyle.define([
  { tag: t.comment, color: 'var(--text-faint)', fontStyle: 'italic' },
  { tag: [t.keyword, t.meta], color: 'var(--accent)', fontWeight: '600' },
  { tag: t.controlKeyword, color: 'var(--accent-hover)' },
  { tag: t.className, color: 'var(--warning)', fontWeight: '600' },
  { tag: t.propertyName, color: 'var(--text)' },
  { tag: t.typeName, color: 'var(--success)' },
  { tag: [t.number, t.atom], color: 'var(--danger)' },
  { tag: [t.string, t.operator, t.punctuation, t.bracket], color: 'var(--text-muted)' },
  { tag: t.special(t.variableName), color: 'var(--accent)', textDecoration: 'underline' },
]);
const theme = EditorView.theme({
  '&': { height: '28rem', color: 'var(--text)', backgroundColor: 'var(--bg-sunken)', border: '1px solid var(--border)' },
  '&.cm-focused': { outline: '2px solid var(--accent)' },
  '&, .cm-scroller': { borderRadius: '6px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' },
  '.cm-content': { caretColor: 'var(--text)' },
  '.cm-cursor': { borderLeftColor: 'var(--text)' },
  '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--text-faint)', border: 'none' },
  '.cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--accent) 30%, transparent)' },
});
onMounted(() => {
  const save = { key: 'Mod-s', preventDefault: true, run: () => (emit('save'), true) };
  view = new EditorView({
    parent: host.value,
    state: EditorState.create({
      doc: props.modelValue,
      extensions: [
        lineNumbers(), history(), mcfunction, syntaxHighlighting(highlight), theme,
        keymap.of([save, ...defaultKeymap, ...historyKeymap]),
        EditorView.contentAttributes.of({ 'aria-label': props.label ?? '' }),
        access.of(accessExtension(props.disabled)),
        EditorView.updateListener.of((u) => u.docChanged && emit('update:modelValue', u.state.doc.toString())),
      ],
    }),
  });
});
watch(() => props.modelValue, (value) => {
  if (view && value !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
});
watch(() => props.disabled, (disabled) => view?.dispatch({ effects: access.reconfigure(accessExtension(disabled)) }));
onBeforeUnmount(() => view?.destroy());</script>
