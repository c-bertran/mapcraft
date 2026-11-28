<!-- v-model = a 26.x entity predicate (keys like "minecraft:flags"); with is-player it is the "minecraft:type_specific/player" object -->
<template>
	<template v-if="!isPlayer">
		<select-entity v-model="data['minecraft:entity_type']" :label="$capitalize($t('builtin.advancement.interface.entityPlayer.type'))" />
		<McInput v-model="data['minecraft:nbt']" :label="$capitalize($t('builtin.advancement.interface.common.nbt'))" />
		<McInput v-model="data['minecraft:team']" :label="$capitalize($t('builtin.advancement.interface.entityPlayer.team'))" />
		<div class="panel p-2 column items-center mt-2 mb-2">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.fluid.flags')) }}</span>
			<div class="row justify-evenly">
				<McCheckbox
					v-for="f of flags"
					:key="f.key"
					:model-value="data['minecraft:flags'][f.key] === null ? 'indeterminate' : data['minecraft:flags'][f.key]"
					@update:model-value="data['minecraft:flags'][f.key] = data['minecraft:flags'][f.key] === null ? true : data['minecraft:flags'][f.key] ? false : null"
					left-label
					:label="$capitalize($t('builtin.advancement.interface.entityPlayer.' + f.label))"
				/>
			</div>
		</div>
		<div class="mt-2">
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.distance'))"
			>
				<div class="column items-center p-2">
					<interface-distance v-model="data['minecraft:distance']" />
				</div>
			</McSection>
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.effect'))"
			>
				<div class="column p-2">
					<interface-effect v-model="data['minecraft:effects']" />
				</div>
			</McSection>
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.location'))"
			>
				<div class="column p-2">
					<interface-biome v-model="data['minecraft:location']" />
				</div>
			</McSection>
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.steppingOn'))"
			>
				<div class="column p-2">
					<interface-biome v-model="data['minecraft:stepping_on']" />
				</div>
			</McSection>
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.equipement'))"
			>
				<div class="column p-2">
					<interface-equipement v-model="data['minecraft:equipment']" />
				</div>
			</McSection>
			<McSection
				v-for="n of nested"
				:key="n.key"
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.' + n.label))"
				@click="create(n.key)"
			>
				<div class="p-2">
					<interface-entity
						v-if="data[n.key] !== null"
						v-model="data[n.key]"
					/>
				</div>
			</McSection>
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
				@click="create('minecraft:type_specific/player')"
			>
				<div class="p-2">
					<interface-entity
						v-if="data['minecraft:type_specific/player'] !== null"
						v-model="data['minecraft:type_specific/player']"
						:is-player="true"
					/>
				</div>
			</McSection>
		</div>
		<div class="panel p-2 column items-center mt-2">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.lightningBolt')) }}</span>
			<McInput
				v-model="data['minecraft:type_specific/lightning'].blocks_set_on_fire"
				type="number"
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.blocksSetOnFire'))"
			/>
			<div class="mt-2">
				<McSection
					:title="$capitalize($t('builtin.advancement.interface.entityPlayer.entityStruck'))"
					@click="createStruck()"
				>
					<div class="p-2">
						<interface-entity
							v-if="data['minecraft:type_specific/lightning'].entity_struck !== null"
							v-model="data['minecraft:type_specific/lightning'].entity_struck"
						/>
					</div>
				</McSection>
			</div>
		</div>
	</template>
	<template v-else>
		<select-gamemode v-model="gamemode" />
		<type-number-range v-model="data.level" :label="$capitalize($t('builtin.advancement.interface.entityPlayer.level'))" />
		<div class="panel p-2 column justify-center items-center mt-2 mb-2">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.recipes')) }}</span>
			<type-recipe v-model="data.recipes" />
		</div>
		<div class="panel p-2 column justify-center items-center mt-2 mb-2">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.advancements')) }}</span>
			<type-state v-model="data.advancements" />
		</div>
		<div class="panel p-2 column justify-center items-center mt-2 mb-2">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.stats')) }}</span>
			<type-stats v-model="data.stats" />
		</div>
		<div class="mt-2">
			<McSection
				:title="$capitalize($t('builtin.advancement.interface.entityPlayer.lookingAt'))"
			>
				<div class="column p-2">
					<interface-entity v-model="data.looking_at" />
				</div>
			</McSection>
		</div>
	</template>
</template>

<script lang="ts">
import { McCheckbox, McInput, McSection } from '@/app/ui';
import { defineComponent, PropType, ref, watch } from 'vue';
import SelectEntity from '../select/entity.vue';
import InterfaceBiome from './biome.vue';
import InterfaceDistance from './distance.vue';
import InterfaceEffect from './effect.vue';
import InterfaceEquipement from './equipement.vue';
import SelectGamemode from '../select/gamemode.vue';
import TypeNumberRange from '../type/numberRange.vue';
import TypeRecipe from '../type/recipe.vue';
import TypeState from '../type/state.vue';
import TypeStats from '../type/stats.vue';
import { entity, gamemodeType, player } from '../../model';

const flags = [
	{ key: 'is_baby', label: 'isBaby' },
	{ key: 'is_on_fire', label: 'isFire' },
	{ key: 'is_sneaking', label: 'isSneaking' },
	{ key: 'is_sprinting', label: 'isSprinting' },
	{ key: 'is_swimming', label: 'isSwimming' }
];
const nested = [
	{ key: 'minecraft:passenger', label: 'passenger' },
	{ key: 'minecraft:vehicle', label: 'vehicle' },
	{ key: 'minecraft:targeted_entity', label: 'targetedEntity' }
] as const;

export default defineComponent({
	name: 'InterfaceEntity',
	components: {
		McCheckbox, McInput, McSection,
		SelectEntity,
		InterfaceBiome,
		InterfaceDistance,
		InterfaceEffect,
		InterfaceEquipement,
		SelectGamemode,
		TypeNumberRange,
		TypeRecipe,
		TypeState,
		TypeStats
	},
	props: {
		modelValue: {
			type: Object as PropType<entity | player | null>,
			required: false,
			default: () => ({})
		},
		isPlayer: {
			type: Boolean as PropType<boolean>,
			default: false
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const m = (props.modelValue ?? {}) as any;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const data = ref<any>(props.isPlayer
			? {
				level: m.level ?? null,
				recipes: m.recipes ?? null,
				advancements: m.advancements ?? null,
				stats: m.stats ?? [],
				looking_at: m.looking_at ?? null
			}
			: {
				'minecraft:entity_type': m['minecraft:entity_type'] ?? null,
				'minecraft:nbt': m['minecraft:nbt'] ?? null,
				'minecraft:team': m['minecraft:team'] ?? null,
				'minecraft:flags': {
					is_baby: m['minecraft:flags']?.is_baby ?? null,
					is_on_fire: m['minecraft:flags']?.is_on_fire ?? null,
					is_sneaking: m['minecraft:flags']?.is_sneaking ?? null,
					is_sprinting: m['minecraft:flags']?.is_sprinting ?? null,
					is_swimming: m['minecraft:flags']?.is_swimming ?? null
				},
				'minecraft:distance': m['minecraft:distance'] ?? null,
				'minecraft:effects': m['minecraft:effects'] ?? null,
				'minecraft:location': m['minecraft:location'] ?? null,
				'minecraft:stepping_on': m['minecraft:stepping_on'] ?? null,
				'minecraft:equipment': m['minecraft:equipment'] ?? null,
				'minecraft:passenger': m['minecraft:passenger'] ?? null,
				'minecraft:vehicle': m['minecraft:vehicle'] ?? null,
				'minecraft:targeted_entity': m['minecraft:targeted_entity'] ?? null,
				'minecraft:type_specific/player': m['minecraft:type_specific/player'] ?? null,
				'minecraft:type_specific/lightning': {
					blocks_set_on_fire: m['minecraft:type_specific/lightning']?.blocks_set_on_fire ?? null,
					entity_struck: m['minecraft:type_specific/lightning']?.entity_struck ?? null
				}
			});
		const gamemode = ref<gamemodeType | null>(m.gamemode?.[0] ?? null); // the game takes a list, the select picks one

		const create = (key: string) => {
			if (data.value[key] === null)
				data.value[key] = {};
		};
		const createStruck = () => {
			const l = data.value['minecraft:type_specific/lightning'];
			if (l.entity_struck === null)
				l.entity_struck = {};
		};

		watch([data, gamemode], () => emit('update:modelValue', props.isPlayer
			? { ...data.value, gamemode: gamemode.value ? [gamemode.value] : null }
			: data.value), { deep: true });

		return {
			data,
			gamemode,
			flags,
			nested,
			create,
			createStruck
		};
	}
});
</script>
