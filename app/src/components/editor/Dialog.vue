<template>
	<q-dialog
		:model-value="!!editor.path"
		square
		persistent
	>
		<q-card style="width: 85%;">
			<q-card-section>
				<div class="text-h6">{{ editor.path.split(/[\\/]/).pop() }}</div>
				<q-banner v-if="editor.error" class="bg-negative text-white" role="alert">{{ editor.error }}</q-banner>
				<q-input v-model="editor.text" type="textarea" label="Minecraft function" :rows="25" :disable="editor.saving" input-style="font-family: monospace" @keydown.ctrl.s.prevent="saveFunction" @keydown.meta.s.prevent="saveFunction" />
				<q-card-actions align="right">
					<q-btn label="Cancel" :disable="editor.saving" @click="closeFunction" />
					<q-btn label="Save" color="positive" :loading="editor.saving" @click="saveFunction" />
				</q-card-actions>
			</q-card-section>
		</q-card>
	</q-dialog>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { editor, closeFunction, saveFunction } from '@/app/editor';

export default defineComponent({
	name: 'DialogEditor',
	setup () {
		return { editor, closeFunction, saveFunction };
	}
});
</script>
