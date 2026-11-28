<template><McDialog :open="$props.dialog" :title="$capitalize($t('builtin.music.create.create'))" @update:open="v => { if (!v) $emit('close'); }">
<McCallout v-if="error" variant="danger">{{ $capitalize($t('builtin.music.create.button', options.name)) }}</McCallout>
<McInput v-model="options.name" :label="$capitalize($t('builtin.music.general.name'))" />
<McSelect v-model="options.category" :options="category" :label="$capitalize($t('builtin.music.general.category'))" />
<McSwitch v-model="options.replace" :label="$capitalize($t('builtin.music.general.replace'))" left-label />
<McInput v-model="options.subtitle" :label="$capitalize($t('builtin.music.general.subtitle'))" />
<template #footer><McButton variant="primary" :label="$capitalize($t('builtin.music.create.create'))" @click="create" /></template></McDialog></template>
<script lang="ts">
import { McDialog, McCallout, McInput, McSelect, McSwitch, McButton } from '@/app/ui';
import { defineComponent, PropType, ref, toRaw } from 'vue';
import { category, sound } from '../interface';

export default defineComponent({
	name: 'Create',
	components: { McDialog, McCallout, McInput, McSelect, McSwitch, McButton },
	props: {
		dialog: {
			type: Boolean,
			required: true,
			default: true,
		},
		existing: {
			type: Object as PropType<Record<string, sound>>,
			required: true
		}
	},
	emits: ['create', 'close'],
	setup (props, { emit }) {
		const category: category[] = ['none', 'ambient', 'block', 'hostile', 'master', 'music', 'neutral', 'player', 'record', 'voice', 'weather'];
		const options = ref<sound>({ category: 'none' } as sound);
		const error = ref<boolean>(false);

		const create = () => {
			const name = options.value.name ?? '';
			// the name is also a folder and a sounds.json key: Minecraft allows [a-z0-9._-]
			if (!/^[a-z0-9._-]+$/.test(name) || props.existing[name]) {
				error.value = true;
				return;
			}
			error.value = false;
			emit('create', { ...toRaw(options.value), sounds: [] });
		};

		return {
			category,
			options,
			error,

			create
		};
	}
});
</script>
