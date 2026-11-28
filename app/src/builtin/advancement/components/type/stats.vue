<template>
	<div class="column items-start width">
		<McButton
			icon="add" aria-label="add"
			class="max-width"
			@click="addStats"
		/>
		<div
			v-for="(el, i) in stats"
			:key="i"
			class="column full-width item-center"
		>
			<select-stats
				v-model="el.type"
				dense
				:label="$capitalize($t('builtin.advancement.interface.type.type'))"
			/>
			<McInput :model-value="el.stat" @update:model-value="el.stat = String($event)" :label="$capitalize($t('builtin.advancement.type.stat'))"/>
			<type-number-range
				v-model="el.value"
				class="pt-2"
				:label="$capitalize($t('builtin.advancement.type.value'))"
			/>
			<McButton icon="delete" aria-label="delete" @click="removeStats(i)"/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McButton } from '@/app/ui';
import { defineComponent, PropType, ref, watch, onBeforeMount } from 'vue';
import SelectStats from '../select/stats.vue';
import TypeNumberRange from '../type/numberRange.vue';
import { stats } from '../../model';

export default defineComponent({
	name: 'TypeStats',
	components: { McInput, McButton,
		SelectStats,
		TypeNumberRange
	},
	props: {
		modelValue: {
			type: Array as PropType<stats[] | null>,
			required: false,
			default: null
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const stats = ref<stats[]>([ ...props.modelValue ?? [] ]);

		const addStats = () => stats.value.push({ type: null, stat: null, value: null });

		const removeStats = (i: number) => stats.value.splice(i, 1);
		
		onBeforeMount(() => {
			if (props.modelValue)
				stats.value = props.modelValue;
			watch(stats, (after) => {
				if (after)
					emit('update:modelValue', after);
			}, { deep: true });
		});

		return {
			stats,

			addStats,
			removeStats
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