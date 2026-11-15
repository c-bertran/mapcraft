<template>
	<img :title="id" :src="src" @error="$imgErr" />
</template>

<script lang="ts">
import { defineComponent, ref, watchEffect } from 'vue';
import { toPublic } from '@/app/plugins/app';
import { textureUrl } from '@/app/gameData';

// Item/block icon read from the client jar on demand.
export default defineComponent({
	name: 'Tex',
	props: { id: { type: String, required: true } },
	setup (props) {
		const src = ref(toPublic('/imgs/minecraft/no_data.png'));
		watchEffect(() => {
			src.value = toPublic('/imgs/minecraft/no_data.png');
			const id = props.id;
			textureUrl(id).then((u) => { if (id === props.id && u) src.value = u; });
		});
		return { src };
	}
});
</script>
