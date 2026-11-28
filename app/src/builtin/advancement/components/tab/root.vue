<template>
	<div>
		<McInput
			:model-value="path" @update:model-value="path = String($event)"
			standard
			:label="$capitalize($t('builtin.advancement.tab.background'))"
		/>
	</div>
</template>

<script lang="ts">
import { McInput } from '@/app/ui';
import { defineComponent, onBeforeMount, ref, watch } from 'vue';
import { advancementsList, indexAdv } from '../../store';

export default defineComponent({
 components: { McInput },
	setup () {
		const path = ref<string>(
			advancementsList.value[indexAdv.value].data.background
			?? 'minecraft:textures/gui/advancements/backgrounds/stone.png'
		);

		onBeforeMount(() => {
			watch(path, (val) => advancementsList.value[indexAdv.value].data.background = val);
		});

		return { path };
	}
});
</script>
