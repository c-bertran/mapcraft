<template>
	<McInput
		v-model="$props.sound.name"
		:label="$capitalize($t('builtin.music.general.name'))"
		:debounce="1000"
	/>
	<McSelect
		v-model="$props.sound.category"
		:options="category"
		:label="$capitalize($t('builtin.music.general.category'))"
	/>
	<McSwitch
		v-model="$props.sound.replace"
		:label="$capitalize($t('builtin.music.general.replace'))"
		left-label
		class="pt-2"
	/>
	<McInput
		v-model="$props.sound.subtitle"
		:label="$capitalize($t('builtin.music.general.subtitle'))"
	/>
	<McButton
		variant="danger"
		:label="$capitalize($t('builtin.music.general.delete'))"
		icon="delete"
		class="mt-4"
		@click="confirmOpen = true"
	/>
<McDialog v-model:open="confirmOpen" :title="$capitalize($t('builtin.music.general.delete'))"><template #footer><McButton variant="secondary" label="Cancel" @click="confirmOpen = false" /><McButton variant="danger" :label="$capitalize($t('builtin.music.general.delete'))" @click="deleteMusic" /></template></McDialog>
</template>

<script lang="ts">
import { McInput, McSelect, McSwitch, McButton, McDialog } from '@/app/ui';
import { defineComponent, onMounted, PropType, watch, ref } from 'vue';
import { category, sound } from '../interface';

export default defineComponent({
	name: 'General',
	components: { McInput, McSelect, McSwitch, McButton, McDialog },
	props: {
		sound: {
			type: Object as PropType<sound>,
			required: true
		}
	},
	emits: ['delete-music', 'change-name'],
	setup (props, { emit }) {
		const category: category[] = ['none', 'ambient', 'block', 'hostile', 'master', 'music', 'neutral', 'player', 'record', 'voice', 'weather'];

		const confirmOpen = ref(false);
		const deleteMusic = () => { confirmOpen.value = false; emit('delete-music'); };

		onMounted(() => {
			watch(() => props.sound.name, (newValue, oldValue) => {
				emit('change-name', newValue, oldValue);
			});
		})

		return {
			confirmOpen,
			category,
			deleteMusic
		};
	}
});
</script>
