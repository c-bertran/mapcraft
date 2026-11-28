<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.lightningStrike.lightning'))"
			class="m-1"
		>
			<interface-entity v-model="data.lightning" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.lightningStrike.bystander'))"
			class="m-1"
		>
			<interface-entity v-model="data.bystander" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import interfaceEntity from '../../interface/entityPlayer.vue';
import type { lightning_strike } from '../../../interfaces/1.20';

export default defineComponent({
	name: 'TabLightningStrike',
	components: {
		McSection,
		interfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<lightning_strike>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<lightning_strike>({
			player: props.modelValue.player ?? null,
			lightning: props.modelValue.lightning ?? null,
			bystander: props.modelValue.bystander ?? null
		} as lightning_strike);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>