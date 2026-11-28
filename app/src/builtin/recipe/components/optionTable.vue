<template>
	<div class="options">
		<div class="row items-center">
			<span class="text-body1">{{ $capitalize($t('builtin.recipe.options.table.shapeless')) }}</span>
			<McSwitch v-model="$props.config.exact" :aria-label="$capitalize($t('builtin.recipe.options.table.exact'))" />
			<span class="text-body1">{{ $capitalize($t('builtin.recipe.options.table.exact')) }}</span>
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
	name: 'OptionTable',
	props: {
		config: {
			type: Object as PropType<{
				exact: boolean,
				group?: string | undefined,
				outputName?: string | undefined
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
