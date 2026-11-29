<template>
	<div class="table">
		<span class="five">{{ $props.index + 1 }}</span>
		<McInput
			v-model.number="$props.modelValue.t" type="number"
			:step="0.05" :min="0"
			:error="!check($props.modelValue.t) || $props.modelValue.t < 0 ? $t('builtin.cutscene.content.table.error.noNeg') : undefined"
			:suffix="$t('builtin.cutscene.content.table.s')"
		/>
		<McInput
			v-for="axis of axes" :key="axis"
			v-model.number="$props.modelValue[axis]"
			type="number" :step="0.01" :error="!check($props.modelValue[axis]) ? $t('builtin.cutscene.content.table.error.noData') : undefined"
		/>
		<McSelect
			v-model="$props.modelValue.transition"
			:options="['ease', 'ease-in', 'ease-in-out', 'ease-out', 'linear']"
		/>
		<div class="seven">
			<McButton
				variant="danger" aria-label="Delete point"
				icon="delete" class="button"
				@click="$emit('delete', $props.modelValue.uid)"
			/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McSelect, McButton } from '@/app/ui';
import { defineComponent, PropType } from 'vue';
import { cutsceneKey } from '../interface';

export default defineComponent({
	name: 'Point',
	components: { McInput, McSelect, McButton },
	props: {
		modelValue: {
			type: Object as PropType<cutsceneKey>,
			required: true
		},
		index: {
			type: Number,
			required: true
		}
	},
	emits: ['update:modelValue', 'delete'],
	setup () {
		return {
			axes: ['x', 'y', 'z', 'rx', 'ry'] as const,
			check: (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x)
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
.table > .five {
	width: 5%;
}
.table > .seven {
	width: 7%;
}
.table > * {
	width: 11.5%;
	text-align: center;
	padding: 0 .5em;
	word-wrap: break-word;
}
</style>
