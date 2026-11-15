<!-- v-model = a 26.x entity predicate (keys like "minecraft:flags"); with is-player it is the "minecraft:type_specific/player" object -->
<template>
	<template v-if="!isPlayer">
		<select-entity v-model="data['minecraft:entity_type']" :label="$capitalize($t('builtin.advancement.interface.entityPlayer.type'))" />
		<q-input v-model="data['minecraft:nbt']" :label="$capitalize($t('builtin.advancement.interface.common.nbt'))" />
		<q-input v-model="data['minecraft:team']" :label="$capitalize($t('builtin.advancement.interface.entityPlayer.team'))" />
		<q-card bordered square flat class="q-pa-sm column align-center q-mt-sm q-mb-sm">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.fluid.flags')) }}</span>
			<div class="row justify-evenly">
				<q-checkbox
					v-for="f of flags"
					:key="f.key"
					v-model="data['minecraft:flags'][f.key]"
					toggle-indeterminate
					left-label
					:label="$capitalize($t('builtin.advancement.interface.entityPlayer.' + f.label))"
				/>
			</div>
		</q-card>
		<q-list bordered class="q-mt-sm">
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.distance'))"
			>
				<div class="column items-center q-pa-sm">
					<interface-distance v-model="data['minecraft:distance']" />
				</div>
			</q-expansion-item>
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.effect'))"
			>
				<div class="column q-pa-sm">
					<interface-effect v-model="data['minecraft:effects']" />
				</div>
			</q-expansion-item>
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.location'))"
			>
				<div class="column q-pa-sm">
					<interface-biome v-model="data['minecraft:location']" />
				</div>
			</q-expansion-item>
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.steppingOn'))"
			>
				<div class="column q-pa-sm">
					<interface-biome v-model="data['minecraft:stepping_on']" />
				</div>
			</q-expansion-item>
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.equipement'))"
			>
				<div class="column q-pa-sm">
					<interface-equipement v-model="data['minecraft:equipment']" />
				</div>
			</q-expansion-item>
			<q-expansion-item
				v-for="n of nested"
				:key="n.key"
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.' + n.label))"
				@click="create(n.key)"
			>
				<div class="q-pa-sm">
					<interface-entity
						v-if="data[n.key] !== null"
						v-model="data[n.key]"
					/>
				</div>
			</q-expansion-item>
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
				@click="create('minecraft:type_specific/player')"
			>
				<div class="q-pa-sm">
					<interface-entity
						v-if="data['minecraft:type_specific/player'] !== null"
						v-model="data['minecraft:type_specific/player']"
						:is-player="true"
					/>
				</div>
			</q-expansion-item>
		</q-list>
		<q-card bordered square flat class="q-pa-sm column align-center q-mt-sm">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.lightningBolt')) }}</span>
			<q-input
				v-model.number="data['minecraft:type_specific/lightning'].blocks_set_on_fire"
				type="number"
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.blocksSetOnFire'))"
			/>
			<q-list class="q-mt-sm">
				<q-expansion-item
					:label="$capitalize($t('builtin.advancement.interface.entityPlayer.entityStruck'))"
					@click="createStruck()"
				>
					<div class="q-pa-sm">
						<interface-entity
							v-if="data['minecraft:type_specific/lightning'].entity_struck !== null"
							v-model="data['minecraft:type_specific/lightning'].entity_struck"
						/>
					</div>
				</q-expansion-item>
			</q-list>
		</q-card>
	</template>
	<template v-else>
		<select-gamemode v-model="gamemode" />
		<type-number-range v-model="data.level" :label="$capitalize($t('builtin.advancement.interface.entityPlayer.level'))" />
		<q-card bordered square flat class="q-pa-sm column justify-center items-center q-mt-sm q-mb-sm">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.recipes')) }}</span>
			<type-recipe v-model="data.recipes" />
		</q-card>
		<q-card bordered square flat class="q-pa-sm column justify-center items-center q-mt-sm q-mb-sm">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.advancements')) }}</span>
			<type-state v-model="data.advancements" />
		</q-card>
		<q-card bordered square flat class="q-pa-sm column justify-center items-center q-mt-sm q-mb-sm">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.entityPlayer.stats')) }}</span>
			<type-stats v-model="data.stats" />
		</q-card>
		<q-list bordered class="q-mt-sm">
			<q-expansion-item
				expand-separator
				:label="$capitalize($t('builtin.advancement.interface.entityPlayer.lookingAt'))"
			>
				<div class="column q-pa-sm">
					<interface-entity v-model="data.looking_at" />
				</div>
			</q-expansion-item>
		</q-list>
	</template>
</template>

<script lang="ts">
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
