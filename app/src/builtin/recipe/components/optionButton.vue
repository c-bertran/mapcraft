<template>
	<div class="buttons">
		<McButton
			variant="danger"
			:label="$capitalize($t('builtin.recipe.options.buttons.delete'))"
			@click="$emit('delete')"
		/>
		<McButton
			variant="primary"
			:label="$capitalize((selectedRecipeName) ? $t('builtin.recipe.options.buttons.save') : $t('builtin.recipe.options.buttons.create'))"
			@click="$emit('create')"
		/>
	</div>
</template>

<script lang="ts">
import { McButton } from '@/app/ui';
import { defineComponent } from 'vue';
import { selectedRecipeName } from '../store';

export default defineComponent({
	components: { McButton },
	name: 'OptionButton',
	emits: ['create', 'delete'],
	setup () {
		return {
			selectedRecipeName
		};
	}
});
</script>

<style scoped>.buttons { display:flex; justify-content:space-evenly; padding:8px; }</style>
