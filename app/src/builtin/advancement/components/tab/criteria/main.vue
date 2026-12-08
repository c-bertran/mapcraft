<template>
	<McButton aria-label="Add" variant="primary"
		icon="add" class="full-width"
		@click="addCriteria()"
	/>

	<div
		v-for="(criteria, i) of selectedAdvancement.child.data.criteria"
		:key="i"
		class="panel mt-2"
	>
		<div
			class="row full-width no-wrap justify-between p-1"
			style="background-color: rgba(0, 0, 0, .05);"
		>
			<div class="row main-select ">
				<McInput
					v-model="selectedAdvancement.child.data.criteria[i].name"
					label="Criteria name"
					class="select"
				/>
				<McSelect
					v-model="selectedAdvancement.child.data.criteria[i].trigger"
					:options="criterias"
					class="select"
					@update:model-value="changeTrigger(i)"
				/>
			</div>
			<McButton aria-label="Delete" variant="danger" icon="delete"
				@click="deleteCriteria(i)"
			/>
		</div>
		<div class="p-1">
			<allay-drop-item-on-block
				v-if="criteria.trigger === 'allay_drop_item_on_block'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<avoid-vibration
				v-else-if="criteria.trigger === 'avoid_vibration'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<bee-nest-destroyed
				v-else-if="criteria.trigger === 'bee_nest_destroyed'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<bred-animals
				v-else-if="criteria.trigger === 'bred_animals'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<brewed-potion
				v-else-if="criteria.trigger === 'brewed_potion'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<changed-dimension
				v-else-if="criteria.trigger === 'changed_dimension'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<channeled-lightning
				v-else-if="criteria.trigger === 'channeled_lightning'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<construct-beacon
				v-else-if="criteria.trigger === 'construct_beacon'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<consume-item
				v-else-if="criteria.trigger === 'consume_item'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<cured-zombie-villager
				v-else-if="criteria.trigger === 'cured_zombie_villager'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<effects-changed
				v-else-if="criteria.trigger === 'effects_changed'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<enchanted-item
				v-else-if="criteria.trigger === 'enchanted_item'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<enter-block
				v-else-if="criteria.trigger === 'enter_block'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<entity-hurt-player
				v-else-if="criteria.trigger === 'entity_hurt_player'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<entity-killed-player
				v-else-if="criteria.trigger === 'entity_killed_player'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<fall-from-height
				v-else-if="criteria.trigger === 'fall_from_height'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<filled-bucket
				v-else-if="criteria.trigger === 'filled_bucket'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<fishing-rod-hooked 
				v-else-if="criteria.trigger === 'fishing_rod_hooked'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<hero-of-the-village
				v-else-if="criteria.trigger === 'hero_of_the_village'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<div v-else-if="criteria.trigger === 'impossible'">
				{{ $capitalize($t('builtin.advancement.trigger.impossible')) }}
			</div>
			<inventory-changed
				v-else-if="criteria.trigger === 'inventory_changed'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<item-durability-changed
				v-else-if="criteria.trigger === 'item_durability_changed'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<item-used-on-block
				v-else-if="criteria.trigger === 'item_used_on_block'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<kill-mob-near-sculk-catalyst
				v-else-if="criteria.trigger === 'kill_mob_near_sculk_catalyst'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<killed-by-arrow
				v-else-if="criteria.trigger === 'killed_by_arrow'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<levitation
				v-else-if="criteria.trigger === 'levitation'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<lightning-strike
				v-else-if="criteria.trigger === 'lightning_strike'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<location
				v-else-if="criteria.trigger === 'location'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<nether-travel
				v-else-if="criteria.trigger === 'nether_travel'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<placed-block
				v-else-if="criteria.trigger === 'placed_block'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<player-generates-container-loot
				v-else-if="criteria.trigger === 'player_generates_container_loot'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<player-hurt-entity
				v-else-if="criteria.trigger === 'player_hurt_entity'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<player-interacted-with-entity
				v-else-if="criteria.trigger === 'player_interacted_with_entity'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<player-killed-entity
				v-else-if="criteria.trigger === 'player_killed_entity'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<recipe-crafted
				v-else-if="criteria.trigger === 'recipe_crafted'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<recipe-unlocked
				v-else-if="criteria.trigger === 'recipe_unlocked'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<ride-entity-in-lava
				v-else-if="criteria.trigger === 'ride_entity_in_lava'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<shot-crossbow
				v-else-if="criteria.trigger === 'shot_crossbow'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<slept-in-bed
				v-else-if="criteria.trigger === 'slept_in_bed'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<slide-down-block
				v-else-if="criteria.trigger === 'slide_down_block'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<started-rinding
				v-else-if="criteria.trigger === 'started_riding'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<summoned-entity
				v-else-if="criteria.trigger === 'summoned_entity'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<tame-animal
				v-else-if="criteria.trigger === 'tame_animal'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<target-hit
				v-else-if="criteria.trigger === 'target_hit'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<thrown-item-picked-up-by-entity
				v-else-if="criteria.trigger === 'thrown_item_picked_up_by_entity'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<thrown-item-picked-up-by-player
				v-else-if="criteria.trigger === 'thrown_item_picked_up_by_player'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<div v-else-if="criteria.trigger === 'tick'">
				{{ $capitalize($t('builtin.advancement.trigger.tick')) }}
			</div>
			<used-ender-eye
				v-else-if="criteria.trigger === 'used_ender_eye'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<used-totem
				v-else-if="criteria.trigger === 'used_totem'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<using-item
				v-else-if="criteria.trigger === 'using_item'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<villager-trade
				v-else-if="criteria.trigger === 'villager_trade'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			<voluntary-exile
				v-else-if="criteria.trigger === 'voluntary_exile'"
				v-model="selectedAdvancement.child.data.criteria[i].conditions"
			/>
			            <any-block-use
                v-else-if="criteria.trigger === 'any_block_use'"
                v-model="selectedAdvancement.child.data.criteria[i].conditions"
            />
			            <default-block-use
                v-else-if="criteria.trigger === 'default_block_use'"
                v-model="selectedAdvancement.child.data.criteria[i].conditions"
            />
			            <crafter-recipe-crafted
                v-else-if="criteria.trigger === 'crafter_recipe_crafted'"
                v-model="selectedAdvancement.child.data.criteria[i].conditions"
            />
			            <fall-after-explosion
                v-else-if="criteria.trigger === 'fall_after_explosion'"
                v-model="selectedAdvancement.child.data.criteria[i].conditions"
            />
			            <player-sheared-equipment
                v-else-if="criteria.trigger === 'player_sheared_equipment'"
                v-model="selectedAdvancement.child.data.criteria[i].conditions"
            />
			            <spear-mobs
                v-else-if="criteria.trigger === 'spear_mobs'"
                v-model="selectedAdvancement.child.data.criteria[i].conditions"
            />
			<template v-else>
				{{ $t('builtin.advancement.trigger.notFound') }}
			</template>
		</div>
	</div>
</template>

<script lang="ts">
import { McButton, McInput, McSelect } from '@/app/ui';
import { defineComponent, onBeforeMount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { capitalize } from '@/app/plugins/app';
import { activeRegistries } from '@/app/core/versions';

import { selectedAdvancement } from '../../../lib/handleAdv';
import { criteria } from '../../../interfaces/1.20';
import { triggers } from '../../../model';

import AnyBlockUse from './any_block_use.vue';
import DefaultBlockUse from './default_block_use.vue';
import CrafterRecipeCrafted from './crafter_recipe_crafted.vue';
import FallAfterExplosion from './fall_after_explosion.vue';
import PlayerShearedEquipment from './player_sheared_equipment.vue';
import SpearMobs from './spear_mobs.vue';
import AllayDropItemOnBlock from './allay_drop_item_on_block.vue';
import AvoidVibration from './avoid_vibration.vue';
import BeeNestDestroyed from './bee_nest_destroyed.vue';
import BredAnimals from './bred_animals.vue';
import BrewedPotion from './brewed_potion.vue';
import ChangedDimension from './changed_dimension.vue';
import ChanneledLightning from './channeled_lightning.vue';
import ConstructBeacon from './construct_beacon.vue';
import ConsumeItem from './consume_item.vue';
import CuredZombieVillager from './cured_zombie_villager.vue';
import EffectsChanged from './effects_changed.vue';
import EnchantedItem from './enchanted_item.vue';
import EnterBlock from './enter_block.vue';
import EntityHurtPlayer from './entity_hurt_player.vue';
import EntityKilledPlayer from './entity_killed_player.vue';
import FallFromHeight from './fall_from_height.vue';
import FilledBucket from './filled_bucket.vue';
import FishingRodHooked from './fishing_rod_hooked.vue';
import HeroOfTheVillage from './hero_of_the_village.vue';
import InventoryChanged from './inventory_changed.vue';
import ItemDurabilityChanged from './item_durability_changed.vue';
import ItemUsedOnBlock from './item_used_on_block.vue';
import KillMobNearSculkCatalyst from './kill_mob_near_sculk_catalyst.vue';
import KilledByArrow from './killed_by_arrow.vue';
import Levitation from './levitation.vue';
import LightningStrike from './lightning_strike.vue';
import Location from './location.vue';
import NetherTravel from './nether_travel.vue';
import PlacedBlock from './placed_block.vue';
import PlayerGeneratesContainerLoot from './player_generates_container_loot.vue';
import PlayerHurtEntity from './player_hurt_entity.vue';
import PlayerInteractedWithEntity from './player_interacted_with_entity.vue';
import PlayerKilledEntity from './player_killed_entity.vue';
import RecipeCrafted from './recipe_crafted.vue';
import RecipeUnlocked from './recipe_unlocked.vue';
import RideEntityInLava from './ride_entity_in_lava.vue';
import ShotCrossbow from './shot_crossbow.vue';
import SleptInBed from './slept_in_bed.vue';
import SlideDownBlock from './slide_down_block.vue';
import StartedRinding from './started_riding.vue';
import SummonedEntity from './summoned_entity.vue';
import TameAnimal from './tame_animal.vue';
import TargetHit from './target_hit.vue';
import ThrownItemPickedUpByEntity from './thrown_item_picked_up_by_entity.vue';
import ThrownItemPickedUpByPlayer from './thrown_item_picked_up_by_player.vue';
import UsedEnderEye from './used_ender_eye.vue';
import UsedTotem from './used_totem.vue';
import UsingItem from './using_item.vue';
import VillagerTrade from './villager_trade.vue';
import VoluntaryExile from './voluntary_exile.vue';

export default defineComponent({
	name: 'TabCriteria',
	components: {
		McButton, McInput, McSelect,
		AnyBlockUse,
		DefaultBlockUse,
		CrafterRecipeCrafted,
		FallAfterExplosion,
		PlayerShearedEquipment,
		SpearMobs,
		AllayDropItemOnBlock,
		AvoidVibration,
		BeeNestDestroyed,
		BredAnimals,
		BrewedPotion,
		ChangedDimension,
		ChanneledLightning,
		ConstructBeacon,
		ConsumeItem,
		CuredZombieVillager,
		EffectsChanged,
		EnchantedItem,
		EnterBlock,
		EntityHurtPlayer,
		EntityKilledPlayer,
		FallFromHeight,
		FilledBucket,
		FishingRodHooked,
		HeroOfTheVillage,
		InventoryChanged,
		ItemDurabilityChanged,
		ItemUsedOnBlock,
		KillMobNearSculkCatalyst,
		KilledByArrow,
		Levitation,
		LightningStrike,
		Location,
		NetherTravel,
		PlacedBlock,
		PlayerGeneratesContainerLoot,
		PlayerHurtEntity,
		PlayerInteractedWithEntity,
		PlayerKilledEntity,
		RecipeCrafted,
		RecipeUnlocked,
		RideEntityInLava,
		ShotCrossbow,
		SleptInBed,
		SlideDownBlock,
		StartedRinding,
		SummonedEntity,
		TameAnimal,
		TargetHit,
		ThrownItemPickedUpByEntity,
		ThrownItemPickedUpByPlayer,
		UsedEnderEye,
		UsedTotem,
		UsingItem,
		VillagerTrade,
		VoluntaryExile
	},
	setup () {
		const { t, te, locale } = useI18n();
		const criterias = ref<{ value: string, label: string }[]>([]);

		const generateCriteriaList = () => {
			// the trigger list is the target version's own (registries); known ids keep their translated label
			criterias.value = activeRegistries().trigger_type.map((id) => {
				const value = id.replace('minecraft:', '');
				const key = `builtin.advancement.trigger.${getTrad(value as criteria)}`;
				return { value, label: capitalize(te(key) ? t(key) : value.replaceAll('_', ' ')) };
			});
		};

		const getTrad = (c: criteria) => c.toLowerCase().replace(/([-_][a-z])/g, (group: string) =>
			group
				.toUpperCase()
				.replace('-', '')
				.replace('_', '')
		);
		const generateRandomName = () => {
			return `default_${[ ...crypto.getRandomValues(new Uint8Array(8)) ]
				.map((e) =>('0' + e.toString(16)).slice(-2))
				.join('')}`;
		};

		const addCriteria = () => {
			selectedAdvancement.value.child.data.criteria.push({
				name: generateRandomName(),
				trigger: null,
				conditions: null,
			} as triggers);
		};
		const changeTrigger = (index: number) => {
			selectedAdvancement.value.child.data.criteria[index].conditions = {} as unknown;
		};
		const deleteCriteria = (index: number) => {
			selectedAdvancement.value.child.data.criteria.splice(index, 1);
		};

		onBeforeMount(() => {
			generateCriteriaList();
			if (!selectedAdvancement.value.child.data.criteria || !selectedAdvancement.value.child.data.criteria.length)
				selectedAdvancement.value.child.data.criteria = [];
			else {
				for (let i = 0; i < selectedAdvancement.value.child.data.criteria.length; i++) {
					if (!Object.prototype.hasOwnProperty.call(selectedAdvancement.value.child.data.criteria[i], 'conditions'))
						selectedAdvancement.value.child.data.criteria[i].conditions = {} as any;
				}
			}
			watch(locale, () => generateCriteriaList());
		});

		return {
			selectedAdvancement,
			criterias,

			getTrad,
			generateRandomName,

			addCriteria,
			changeTrigger,
			deleteCriteria
		};
	}
});
</script>

<style scoped>
.main-select {
	width: 70%;
}
.select {
	width: 50%;
}
</style>
