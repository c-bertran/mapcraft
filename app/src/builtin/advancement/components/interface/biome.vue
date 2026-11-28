<template>
	<div class="column gap-2">
		<biome v-model="data.biomes" :label="$capitalize($t('builtin.advancement.interface.biome.biome'))" hint="minecraft:plains or #minecraft:is_forest" />
		<div class="panel p-2 column items-center">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.common.block')) }}</span>
			<block v-model="data.block" />
		</div>
		<div class="panel p-2 column items-center">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.biome.fluid')) }}</span>
			<fluid v-model="data.fluid" />
		</div>
		<dimension v-model="data.dimension" />
		<structure v-model="data.structures" :label="$capitalize($t('builtin.advancement.interface.biome.feature'))" />
		<McSwitch :model-value="!!data.smokey" @update:model-value="v => data.smokey = v" :label="$capitalize($t('builtin.advancement.interface.biome.smokey'))" />
		<div class="p-2 gap-2 column items-center">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.biome.position')) }}</span>
			<number-range v-model="data.position.x" :label="$capitalize($t('builtin.advancement.interface.common.x'))"/>
			<number-range v-model="data.position.y" :label="$capitalize($t('builtin.advancement.interface.common.y'))"/>
			<number-range v-model="data.position.z" :label="$capitalize($t('builtin.advancement.interface.common.z'))"/>
		</div>
		<div class="panel p-2 column items-center">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.biome.light')) }}</span>
			<div class="row justify-center pt-2">
				<light v-model="data.light" />
			</div>
		</div>
	</div>
</template>

<script lang="ts">
import { McSwitch } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import { biome as biomeInterface } from '../../model';

import block from './block.vue';
import fluid from './fluid.vue';
import light from './light.vue';
import biome from '../select/biome.vue';
import structure from '../select/structure.vue';
import dimension from '../select/dimension.vue';
import numberRange from '../type/numberRange.vue';

export default defineComponent({
	name: 'InterfaceBiome',
	components: {
		McSwitch,
		biome,
		block,
		fluid,
		light,
		structure,
		dimension,
		numberRange
	},
	props: {
		modelValue: {
			type: Object as PropType<biomeInterface | null>,
			required: false,
			default: {} as biomeInterface
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<biomeInterface>({
			biomes: props.modelValue?.biomes ?? null,
			block: props.modelValue?.block ?? null,
			fluid: props.modelValue?.fluid ?? null,
			dimension: props.modelValue?.dimension ?? null,
			structures: props.modelValue?.structures ?? null,
			smokey: props.modelValue?.smokey ?? null,
			position: {
				x: props.modelValue?.position?.x ?? null,
				y: props.modelValue?.position?.y ?? null,
				z: props.modelValue?.position?.z ?? null
			},
			light: props.modelValue?.light ?? null
		} as biomeInterface);

		onBeforeMount(() => {
			watch(data, (after) => {
				if (after)
					emit('update:modelValue', after);
			}, { deep: true });
		});

		return {
			data
		};
	}
});
</script>
