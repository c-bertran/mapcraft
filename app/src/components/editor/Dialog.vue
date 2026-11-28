<template>
 <McDialog :open="!!editor.path" :title="editor.path.split(/[\\/]/).pop() || 'Minecraft function'" @update:open="v => { if (!v && !editor.saving) closeFunction(); }">
  <McCallout v-if="editor.error" variant="danger" role="alert">{{ editor.error }}</McCallout>
  <McInput v-model="editor.text" label="Minecraft function" :rows="25" :disabled="editor.saving" mono @keydown.ctrl.s.prevent="saveFunction" @keydown.meta.s.prevent="saveFunction" />
  <template #footer>
   <McButton label="Cancel" :disabled="editor.saving" @click="closeFunction" />
   <McButton label="Save" variant="primary" :loading="editor.saving" @click="saveFunction" />
  </template>
 </McDialog>
</template>
<script lang="ts">
import { McButton, McInput, McCallout, McDialog } from '@/app/ui';
import { defineComponent } from 'vue';
import { editor, closeFunction, saveFunction } from '@/app/editor';

export default defineComponent({
	name: 'DialogEditor',
 components: { McButton, McInput, McCallout, McDialog },
	setup () {
		return { editor, closeFunction, saveFunction };
	}
});
</script>
