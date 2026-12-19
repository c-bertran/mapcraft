<template>
  <McDialog
    :open="!!editor.path"
    :title="editor.path.split(/[\\/]/).pop() || 'Minecraft function'"
    @update:open="onOpen"
  >
    <McCallout v-if="editor.error" variant="danger" role="alert">{{ editor.error }}</McCallout>
    <CodeEditor
      v-model="editor.text"
      label="Minecraft function"
      :disabled="editor.saving"
      @save="saveFunction"
    />
    <template #footer>
      <McButton label="Cancel" :disabled="editor.saving" @click="closeFunction" />
      <McButton label="Save" variant="primary" :loading="editor.saving" @click="saveFunction" />
    </template>
  </McDialog>
</template>

<script setup lang="ts">
import { McButton, McCallout, McDialog } from '@/app/ui';
import CodeEditor from './CodeEditor.vue';
import { editor, closeFunction, saveFunction } from '@/app/editor';

function onOpen(open: boolean) {
  if (!open && !editor.saving) closeFunction();
}
</script>
