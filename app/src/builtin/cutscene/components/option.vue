<template><div class="row justify-between items-center gap-2 py-2">
<strong>{{ $props.modelValue.cutscene.name }}</strong><span>{{ printTime($props.modelValue.cutscene.duration) }}</span>
<div class="row gap-1">
<McButton variant="secondary" icon="line_start_diamond" :aria-label="$t('builtin.cutscene.content.menu.editStart')" :title="$t('builtin.cutscene.content.menu.editStart')" @click="$emit('open', 'start')" />
<McButton variant="secondary" icon="route" :aria-label="$t('builtin.cutscene.content.menu.editDuring')" :title="$t('builtin.cutscene.content.menu.editDuring')" @click="$emit('open', 'during')" />
<McButton variant="secondary" icon="line_end_diamond" :aria-label="$t('builtin.cutscene.content.menu.editEnd')" :title="$t('builtin.cutscene.content.menu.editEnd')" @click="$emit('open', 'end')" />
<McButton variant="secondary" icon="settings" :aria-label="$t('builtin.cutscene.content.menu.option')" @click="modal = true" />
<McButton variant="primary" icon="save" :aria-label="$t('builtin.cutscene.content.menu.save.start')" @click="$emit('save', false)" />
<McButton variant="primary" icon="videocam" :aria-label="$t('builtin.cutscene.content.menu.generate.start')" :disabled="$props.modelValue.points.length <= 1" @click="$emit('generate')" />
</div><McDialog v-model:open="modal" :title="$t('builtin.cutscene.option.title')"><option-modal :model-value="$props.modelValue" /></McDialog></div>
	<div class="table table-header">
		<span class="text-h6 five"></span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.x')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.y')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.z')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.rx')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.ry')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.duration')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.transition')) }}</span>
	</div>
</template>

<script lang="ts">
import { McButton, McDialog } from '@/app/ui';
import { defineComponent, ref, PropType } from 'vue';
import { cutscene } from '../interface';
import OptionModal from './optionModal.vue';

export default defineComponent({
	name: 'Options',
	components: {
		McButton, McDialog, OptionModal
	},
	props: {
		modelValue: {
			type: Object as PropType<cutscene>,
			required: true
		}
	},
	emits: ['update:modelValue', 'open', 'save', 'generate'],
	setup () {
		const modal = ref<boolean>(false);

		const printTime = (seconds: number) => {
			const print = (x: number) => (x < 10)
				? `0${x}`
				: x;
			let hours = 0, minutes = 0;

			if (seconds >= 3600) {
				hours = Math.round(seconds / 3600);
				seconds %= 3600;
			}
			if (seconds >= 60) {
				minutes = Math.round(seconds / 60);
				seconds %= 60;
			}
			seconds = Math.round(seconds);
			return `${print(hours)}:${print(minutes)}:${print(seconds)}`;
		};

		return {
			modal,
			printTime
		};
	}
});
</script>

<style scoped>
.table {
	width: 100%;
	display: inline-flex;
	align-items: baseline;
	margin-bottom: .2em;
}
.table-header {
	position: sticky;
}
.table > .duration {
	display: inline-flex;
	align-items: center;
	flex-wrap: nowrap;
}
.table > .five {
	width: 5%;
}
.table > .seven {
	width: 7%;
}
.table > * {
	width: 12.57%;
	text-align: center;
	padding: 0 .5em;
	word-wrap: break-word;
}
</style>
