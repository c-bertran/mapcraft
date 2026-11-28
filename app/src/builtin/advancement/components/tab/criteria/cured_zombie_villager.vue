<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.villagerTrade.villager'))"
			class="p-1"
		>
			<interface-entity v-model="data.villager" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.curedZombieVillager.zombie'))"
			class="p-1"
		>
			<interface-entity v-model="data.zombie" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceEntity from '../../interface/entityPlayer.vue';
import { cured_zombie_villager } from '../../../interfaces/1.17_1.19';
import { entity } from '../../../model';

export default defineComponent({
	name: 'TabCuredZombieVillager',
	components: {
		McSection,
		InterfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<cured_zombie_villager>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<cured_zombie_villager>({
			villager: props.modelValue.villager ?? {} as entity,
			zombie: props.modelValue.zombie ?? {} as entity
		} as cured_zombie_villager);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
