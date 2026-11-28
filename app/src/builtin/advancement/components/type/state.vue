<template>
	<div class="column items-start width">
		<McButton
			icon="add" aria-label="add"
			class="max-width"
			@click="addState"
		/>
		<div
			v-for="(el, i) in states"
			:key="i"
			class="row no-wrap full-width justify-between"
		>
			<McInput :model-value="el.key" @update:model-value="el.key = String($event)" :label="$capitalize($t('builtin.advancement.type.key'))" />
			<McInput :model-value="el.value" @update:model-value="el.value = String($event)" :label="$capitalize($t('builtin.advancement.type.value'))" />
			<McButton icon="delete" aria-label="delete" @click="removeState(i)"/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McButton } from '@/app/ui';
import { defineComponent, PropType, ref, watch, onBeforeMount } from 'vue';
import { state } from '../../model';

interface stateInterface {
	key: string,
	value: string
}

export default defineComponent({
 components: { McInput, McButton },
	name: 'TypeState',
	props: {
		modelValue: {
			type: Object as PropType<state | null>,
			required: false,
			default: null
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const states = ref<stateInterface[]>([]);
		if (props.modelValue) {
			for (const key in props.modelValue)
				states.value.push({ key, value: props.modelValue[key] });
		}

		const addState = () => states.value.push({ key: '', value: '' });

		const removeState = (i: number) => states.value.splice(i, 1);
		
		onBeforeMount(() => {
			watch(states, (after) => {
				if (after) {
					const ret: state = {};
					for (const el of states.value) {
						if (el.key)
							ret[el.key] = el.value ?? '';
					}
					emit('update:modelValue', ret);
				}
			}, { deep: true });
		});

		return {
			states,

			addState,
			removeState
		};
	}
});
</script>

<style scoped>
.width {
	width: 390px;
}
.max-width {
	width: 100%;
}
</style>