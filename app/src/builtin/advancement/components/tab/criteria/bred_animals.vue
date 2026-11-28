<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.bredAnimals.child'))"
			class="m-1"
		>
			<interface-entity v-model="data.child" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.bredAnimals.parent'))"
			class="m-1"
		>
			<interface-entity v-model="data.parent" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.bredAnimals.partner'))"
			class="m-1"
		>
			<interface-entity v-model="data.partner" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceEntity from '../../interface/entityPlayer.vue';
import { bred_animals } from '../../../interfaces/1.17_1.19';
import { entity } from '../../../model';

export default defineComponent({
	name: 'TabBredAnimals',
	components: {
		McSection,
		InterfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<bred_animals>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<bred_animals>({
			child: props.modelValue.child ?? {} as entity,
			parent: props.modelValue.parent ?? {} as entity,
			partner: props.modelValue.partner ?? {} as entity
		} as bred_animals);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
