<template>
  <McDialog
    :open="!!editor.path"
    :title="editor.path.split(/[\\/]/).pop() || 'Minecraft function'"
    @update:open="onOpen"
  >
    <McCallout v-if="editor.error" variant="danger" role="alert">{{ editor.error }}</McCallout>
    <McInput
      v-model="editor.text"
      label="Minecraft function"
      :rows="25"
      :disabled="editor.saving"
      mono
      @keydown.ctrl.s.prevent="saveFunction"
      @keydown.meta.s.prevent="saveFunction"
    />
    <template #footer>
      <McButton label="Cancel" :disabled="editor.saving" @click="closeFunction" />
      <McButton label="Save" variant="primary" :loading="editor.saving" @click="saveFunction" />
    </template>
  </McDialog>
</template>

<script setup lang="ts">
import { McButton, McInput, McCallout, McDialog } from '@/app/ui';
import { editor, closeFunction, saveFunction } from '@/app/editor';

function onOpen(open: boolean) {
  if (!open && !editor.saving) closeFunction();
}
</script>
