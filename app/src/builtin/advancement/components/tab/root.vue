<template>
	<div>
		<q-input
			v-model="path"
			standard
			:label="$capitalize($t('builtin.advancement.tab.background'))"
		/>
	</div>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, ref, watch } from 'vue';
import { advancementsList, indexAdv } from '../../store';

export default defineComponent({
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
