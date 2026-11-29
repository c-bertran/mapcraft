<template><div class="row justify-between items-center gap-2 py-2">
<strong>{{ $props.modelValue.name }}</strong><span>{{ printTime(duration) }}</span>
<div class="row gap-1">
<McButton variant="secondary" icon="line_start_diamond" :aria-label="$t('builtin.cutscene.content.menu.editStart')" :title="$t('builtin.cutscene.content.menu.editStart')" @click="$emit('open', 'start')" />
<McButton variant="secondary" icon="route" :aria-label="$t('builtin.cutscene.content.menu.editDuring')" :title="$t('builtin.cutscene.content.menu.editDuring')" @click="$emit('open', 'during')" />
<McButton variant="secondary" icon="line_end_diamond" :aria-label="$t('builtin.cutscene.content.menu.editEnd')" :title="$t('builtin.cutscene.content.menu.editEnd')" @click="$emit('open', 'end')" />
<McButton variant="secondary" icon="settings" :aria-label="$t('builtin.cutscene.content.menu.option')" @click="modal = true" />
<McButton variant="primary" icon="save" :aria-label="$t('builtin.cutscene.content.menu.save.start')" :title="$t('builtin.cutscene.content.menu.save.start')" @click="$emit('save', false)" />
</div><McDialog v-model:open="modal" :title="$t('builtin.cutscene.option.title')"><option-modal :model-value="$props.modelValue" /></McDialog></div>
	<div class="table table-header">
		<span class="text-h6 five"></span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.time')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.x')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.y')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.z')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.rx')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.ry')) }}</span>
		<span class="text-h6">{{ $capitalize($t('builtin.cutscene.content.header.transition')) }}</span>
	</div>
</template>

<script lang="ts">
import { McButton, McDialog } from '@/app/ui';
import { computed, defineComponent, ref, PropType } from 'vue';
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
	emits: ['update:modelValue', 'open', 'save'],
	setup (props) {
		const modal = ref<boolean>(false);
		// Keys are at absolute times: the cutscene lasts until the last one.
		const duration = computed(() => Math.max(0, ...props.modelValue.keys.map((k) => Number(k.t) || 0)));

		const printTime = (total: number) => {
			const two = (x: number) => String(x).padStart(2, '0');
			const s = Math.round(total);
			return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
		};

		return {
			modal,
			duration,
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
.table > .five {
	width: 5%;
}
.table > * {
	width: 11.5%;
	text-align: center;
	padding: 0 .5em;
	word-wrap: break-word;
}
</style>
