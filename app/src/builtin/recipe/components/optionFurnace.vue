<template>
	<div class="options">
		<div class="column justify-center items-center">
			<McInput
				v-model.number="$props.config.experience"
				:label="$capitalize($t('builtin.recipe.options.furnace.experience'))"
				type="number"
				:step="0.1" :min="0"
				class="max-width"
			/>
		</div>
		<div class="column justify-center items-center">
			<McInput
				v-model.number="$props.config.time"
				:label="$capitalize($t('builtin.recipe.options.furnace.time'))"
				type="number"
				:step="0.1" :min="0"
				class="max-width"
			 suffix="s" />
		</div>
		<div class="column justify-center items-center">
			<McInput
				v-model="$props.config.group"
				:label="$capitalize($t('builtin.recipe.options.group'))"
			/>
		</div>
		<div class="column justify-center items-center">
			<McInput
				v-model="$props.config.outputName"
				:label="$capitalize($t('builtin.recipe.options.name'))"
			/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McSwitch } from '@/app/ui';
import { defineComponent, onBeforeMount, type PropType } from 'vue';
import random from './random';

export default defineComponent({
	components: { McInput, McSwitch },
	name: 'OptionFurnace',
	props: {
		config: {
			type: Object as PropType<{
				experience: number,
				time: number,
				group?: string,
				outputName?: string
			}>,
			required: true
		}
	},
	setup (props) {
		onBeforeMount(() => {
			if (!props.config.outputName)
				props.config.outputName = random();
		});
	}
});
</script>

<style scoped>.options { display:flex; justify-content:space-evenly; align-items:center; gap: 12px; flex-wrap:wrap; margin:16px; }</style>
