<template>
	<div class="table">
		<span class="five">{{ $props.modelValue.point }}</span>
		<McInput
			v-model.number="$props.modelValue.x"
			type="number" :step="0.01" :error="!check($props.modelValue.x) ? 'Invalid number' : undefined"
		/>
		<McInput
			v-model.number="$props.modelValue.y"
			type="number" :step="0.01" :error="!check($props.modelValue.y) ? 'Invalid number' : undefined"
		/>
		<McInput
			v-model.number="$props.modelValue.z"
			type="number" :step="0.01" :error="!check($props.modelValue.z) ? 'Invalid number' : undefined"
		/>
		<McInput
			v-model.number="$props.modelValue.rx"
			type="number" :step="0.01" :error="!check($props.modelValue.rx) ? 'Invalid number' : undefined"
		/>
		<McInput
			v-model.number="$props.modelValue.ry"
			type="number" :step="0.01" :error="!check($props.modelValue.ry) ? 'Invalid number' : undefined"
		/>
		<div class="duration">
			<McInput
				v-model.number="$props.modelValue.duration" type="number"
				:step="0.1" :min="0"
				:disabled="$props.disable" :error="!check($props.modelValue.duration) || $props.modelValue.duration < 0 ? 'Invalid duration' : undefined"
				class="mr-1"
			 :suffix="$t('builtin.cutscene.content.table.s')" />
		</div>
		<McSelect
			v-model="$props.modelValue.transition"
			:disabled="$props.disable"
			:options="['ease', 'ease-in', 'ease-in-out', 'ease-out', 'linear']"
		/>
		<div class="seven">
			<McButton
				variant="danger" aria-label="Delete point"
				icon="delete" class="button"
				@click="$emit('delete', $props.modelValue.point)"
			/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McSelect, McButton } from '@/app/ui';
import { defineComponent, PropType } from 'vue';
import { cutscenePointInterface } from '../interface';

export default defineComponent({
	name: 'Point',
	components: { McInput, McSelect, McButton },
	props: {
		modelValue: {
			type: Object as PropType<cutscenePointInterface>,
			required: true
		},
		disable: {
			type: Boolean,
			required: false,
			default: false
		}
	},
	emits: ['update:modelValue', 'delete'],
	setup () {
		return {
			check: (x: any): boolean => typeof(x) !== 'undefined' && x !== null && typeof(x) === 'number'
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
.table > .duration {
	display: inline-flex;
	align-items: center;
	flex-wrap: nowrap;
}
.table > * {
	width: 12.57%;
	text-align: center;
	padding: 0 .5em;
	word-wrap: break-word;
}
</style>
