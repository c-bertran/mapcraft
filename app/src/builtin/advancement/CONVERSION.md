# Advancement criteria: 1.21.1 -> 26.3 conversion rule

Applies to `components/tab/criteria/<trigger>.vue`, one file at a time. Reference conversions: `location.vue` (edited), `inventory_changed.vue` and `player_killed_entity.vue` (needed no edit, see rule 2). Generator: `app/src/core/gen/advancement.ts`; its test and `tests/sample-map/mapcraft.yaml` show the exact output.

Verified against: minecraft.wiki Advancement_definition (trigger list + fields), Advancement/Conditions/{entity,item,location,block,damage_type,damage}, and the vanilla 26.3 advancements in `.cache/reports/26.3/data/minecraft/advancement/` (ground truth: grep it for any trigger).

## How it works now (read first)
- `data` in a criterion file IS the 26.3 `conditions` JSON. The shared components in `components/interface/` already emit 26.3 predicates: `interface/item.vue` = item predicate (`items`, `count`, `predicates`), `interface/biome.vue` = location predicate (`biomes`, `block.blocks`, `structures`, ...), `interface/entityPlayer.vue` = entity predicate (keys `minecraft:entity_type`, `minecraft:flags`, ...), `interface/type.vue` = damage_type predicate (`tags`, `direct_entity`, `source_entity`). `interface/damage.vue`, `distance.vue`, `slot.vue`, `light.vue`, `equipement.vue` are unchanged. Selects (`select/blockItem.vue`, `entity.vue`) read `registries.json`; biome/structure/potion are plain text inputs (no registry list exists).
- The saved yaml is cleaned by `lib/reduceJson.ts` and again by the generator (null, '', {}, [] are dropped), so `null` is the "unset" initial value. Never initialise numbers with 0 (0 is a real constraint).
- The generator wraps entity predicates. NEVER write `{ type: 'minecraft:entity_properties', ... }` in a .vue. Keys wrapped at the root of `conditions`: `player, entity, child, parent, partner, villager, zombie, source, lightning, bystander, projectile`, and each entry of `victims`. Entity predicates nested deeper (`damage.source_entity`, `killing_blow.direct_entity`, `minecraft:passenger`, ...) stay bare.

## Rules (apply in order, per file)
1. Trigger id. The file name must be in `trigger_type` (the appendix lists all 58). If it is not: `killed_by_crossbow` -> `git mv` to `killed_by_arrow.vue`, fields `fired_from_weapon` (item predicate, was `item`), `unique_entity_types` (number or range), `victims` (list of entity predicates); update `name:` and the component name. Any other id absent from the list: do not convert, name it in your report (the generator drops criteria with an unknown trigger, so nothing breaks).
2. Fields. Find the trigger's line in the appendix. Keep exactly those fields in the initial `data` object, the emit and the template; delete the others. Add a listed field the file lacks only if a component exists for it (item -> `interface/item.vue`, entity -> `interface/entityPlayer.vue`, number/range -> `type/numberRange.vue`), otherwise a plain `q-input`. `player` is on every trigger: do not add it. If the file only forwards `data.x` to a shared component under a name that is in the appendix, it needs NO edit (`inventory_changed.vue` and `player_killed_entity.vue`): write "no change" in your report.
3. `__at_root__` is removed. Files using it (`hero_of_the_village`, `slept_in_bed`, `voluntary_exile`) follow `location.vue`: `data = { player: { 'minecraft:location': props.modelValue.player?.['minecraft:location'] ?? null } }`, template `<interface-biome v-model="data.player['minecraft:location']" />`, `watch(data, ..., { deep: true })`. Drop the `__at_root__` key and the `interfaces/1.17_1.19` import (use a local `interface conditions`, as `location.vue` does).
4. Item predicates. A v1 `{ item, nbt, tag, potion, durability, enchantements, stored_enchantements }` is now `{ items: '<id>|#tag', count, predicates: { 'minecraft:damage': { durability }, 'minecraft:custom_data': '<snbt>', 'minecraft:potion_contents': '<potion id>', 'minecraft:enchantments': [{ enchantments: '<id>', levels }], 'minecraft:stored_enchantments': [...] } }` (`components` = exact match, not exposed). `interface-item` does it; a file that builds an item object by hand must switch to `interface-item`. Initialise item models with `null` or `{} as item`, never `item: ''`. `type/ingredients.vue` (v1 ingredient model) is not used any more: `ingredients` (`recipe_crafted`, `crafter_recipe_crafted`) is a list of item predicates, use a list of `interface-item` as `inventory_changed.vue` does for `items`.
5. Renames at the conditions root: `block` -> `blocks` (id or `#tag`; `bee_nest_destroyed`, `enter_block`, `slide_down_block`), `recipe` -> `recipes` (`recipe_unlocked`, `recipe_crafted`: string or list), `feature` -> `structures`, `biome` -> `biomes` (inside a location predicate; `interface-biome` does it), `equipement` -> `minecraft:equipment`, `effects` stays `{ '<effect id>': { amplifier, duration } }`. `state` is `{ '<property>': '<value>' }` unchanged.
6. Location-condition triggers. In v1 `{ block, item, location, state }` were separate fields. In 26.3 `location` is a loot condition (`placed_block`, `item_used_on_block`, `allay_drop_item_on_block`, new `any_block_use`, `default_block_use`). Emit (vanilla shape, see `adventure/lighten_up.json`):
   `{ location: { type: 'minecraft:all_of', terms: [ { type: 'minecraft:location_check', predicate: <location predicate; the block goes in predicate.block> }, { type: 'minecraft:match_tool', predicate: <item predicate> } ] } }`.
   `placed_block` may be a single `{ type: 'minecraft:match_block', blocks: '<id>', state: {...} }` or the same all_of. Build it in the `watch` from the `interface-biome` (location) and `interface-item` (tool) models; omit a term whose model is empty, omit `location` when both are empty; when reading `props.modelValue` back, read the terms by `type`.
7. `avoid_vibration`, `started_riding`: conditions are `player` only. If the file has no UI worth keeping, make it `player` with `interface-entity` (`data.player` = bare entity predicate, rule-3 shape).
8. Removed v1 things: damage-type booleans (`bypasses_*`, `is_*`) are damage_type tags now (done in `interface/type.vue`); `is_magic` has no equivalent; `telemetry` is not generated. Do not re-add them.
9. New files (`any_block_use`, `default_block_use`, `crafter_recipe_crafted`, `fall_after_explosion`, `player_sheared_equipment`, `spear_mobs`): copy the closest converted file (location conditions -> `item_used_on_block.vue`, `recipes` -> `recipe_unlocked.vue`, `distance`/`start_position` -> `fall_from_height.vue`, entity + item -> `player_interacted_with_entity.vue`, `count` -> one `type/numberRange.vue`) and name the component `Tab<PascalTrigger>`. `tick` and `impossible` have no conditions and are already inline in `main.vue`.
10. Do NOT edit `criteria/main.vue`, `model.ts`, `interface/*`, `select/*`, `lib/*` or the generator (other workers run in parallel). For each new or renamed file report the `main.vue` lines the advisor must add (import + `<x v-else-if="criteria.trigger === '...'" v-model="selectedAdvancement.child.data.criteria[i].conditions" />`) and any `model.ts` type you need. Types: import from `../../../model`; the old `interfaces/1.17_1.19` and `1.20` types are not updated.
11. Check: `npx vue-tsc --noEmit` from `app/` prints nothing for your files. Final proof is the boot test: `node scripts/gen-sample.ts && BOOT_RUN=<n> bash scripts/boot-test.sh datapack .cache/sample/datapack` after adding one criterion of your trigger to `tests/sample-map/mapcraft.yaml` (only when the advisor asks).

## Appendix: 26.3 conditions fields per trigger (wiki; every trigger also accepts `player`)
Extracted mechanically from the wiki page, so a field of the form `<name>` may be a number, a range, a string or a list as the wiki says; check the wiki section when unsure. Spot-checked against vanilla: `bee_nest_destroyed` (`blocks`, `item`, `num_bees_inside`), `enter_block` (`blocks`, `state`), `changed_dimension` (`from`, `to`), `recipe_unlocked` (`recipes`), `killed_by_arrow` (`fired_from_weapon`, `unique_entity_types`), `fall_from_height` (`distance`, `start_position` = location predicate), `spear_mobs` (`count`), `channeled_lightning` (`victims` = list of entity predicates).

The wiki still says `block` for `bee_nest_destroyed`, `enter_block` and `slide_down_block`; vanilla 26.3 uses `blocks` (corrected below). If a field looks missing, grep the vanilla advancements before trusting the list.

- allay_drop_item_on_block: `location`
- any_block_use: `location`
- avoid_vibration: `(none)`
- bee_nest_destroyed: `blocks, item, num_bees_inside`
- bred_animals: `child, parent, partner`
- brewed_potion: `potion`
- changed_dimension: `from, to`
- channeled_lightning: `victims`
- construct_beacon: `level`
- consume_item: `item`
- crafter_recipe_crafted: `recipes, ingredients`
- cured_zombie_villager: `villager, zombie`
- default_block_use: `location`
- effects_changed: `effects, source`
- enchanted_item: `item, levels`
- enter_block: `blocks, state`
- entity_hurt_player: `damage`
- entity_killed_player: `entity, killing_blow`
- fall_after_explosion: `start_position, distance, source`
- fall_from_height: `start_position, distance`
- filled_bucket: `item`
- fishing_rod_hooked: `entity, item, rod`
- hero_of_the_village: `(none)`
- impossible: `(none)`
- inventory_changed: `items, slots`
- item_durability_changed: `durability, item`
- item_used_on_block: `location`
- kill_mob_near_sculk_catalyst: `entity, killing_blow`
- killed_by_arrow: `fired_from_weapon, unique_entity_types, victims`
- levitation: `distance, duration`
- lightning_strike: `lightning, bystander`
- location: `(none)`
- nether_travel: `start_position, distance`
- placed_block: `location`
- player_generates_container_loot: `loot_tables`
- player_hurt_entity: `damage, entity`
- player_interacted_with_entity: `item, entity`
- player_killed_entity: `entity, killing_blow`
- player_sheared_equipment: `entity, item`
- recipe_crafted: `recipes, ingredients`
- recipe_unlocked: `recipes`
- ride_entity_in_lava: `start_position, distance`
- shot_crossbow: `item`
- slept_in_bed: `(none)`
- slide_down_block: `blocks, state`
- spear_mobs: `player, count`
- started_riding: `(none)`
- summoned_entity: `entity`
- tame_animal: `entity`
- target_hit: `signal_strength, projectile`
- thrown_item_picked_up_by_entity: `item, entity`
- thrown_item_picked_up_by_player: `item, entity`
- tick: `(none)`
- used_ender_eye: `distance`
- used_totem: `item`
- using_item: `item`
- villager_trade: `item, villager`
- voluntary_exile: `(none)`

## Remaining files (4 batches)

### Batch 1 (14)
- app/src/builtin/advancement/components/tab/criteria/allay_drop_item_on_block.vue
- app/src/builtin/advancement/components/tab/criteria/any_block_use.vue (NEW file)
- app/src/builtin/advancement/components/tab/criteria/default_block_use.vue (NEW file)
- app/src/builtin/advancement/components/tab/criteria/item_used_on_block.vue
- app/src/builtin/advancement/components/tab/criteria/placed_block.vue
- app/src/builtin/advancement/components/tab/criteria/hero_of_the_village.vue
- app/src/builtin/advancement/components/tab/criteria/slept_in_bed.vue
- app/src/builtin/advancement/components/tab/criteria/voluntary_exile.vue
- app/src/builtin/advancement/components/tab/criteria/avoid_vibration.vue
- app/src/builtin/advancement/components/tab/criteria/bee_nest_destroyed.vue
- app/src/builtin/advancement/components/tab/criteria/bred_animals.vue
- app/src/builtin/advancement/components/tab/criteria/brewed_potion.vue
- app/src/builtin/advancement/components/tab/criteria/changed_dimension.vue
- app/src/builtin/advancement/components/tab/criteria/channeled_lightning.vue

### Batch 2 (14)
- app/src/builtin/advancement/components/tab/criteria/construct_beacon.vue
- app/src/builtin/advancement/components/tab/criteria/consume_item.vue
- app/src/builtin/advancement/components/tab/criteria/cured_zombie_villager.vue
- app/src/builtin/advancement/components/tab/criteria/effects_changed.vue
- app/src/builtin/advancement/components/tab/criteria/enchanted_item.vue
- app/src/builtin/advancement/components/tab/criteria/enter_block.vue
- app/src/builtin/advancement/components/tab/criteria/entity_hurt_player.vue
- app/src/builtin/advancement/components/tab/criteria/entity_killed_player.vue
- app/src/builtin/advancement/components/tab/criteria/fall_from_height.vue
- app/src/builtin/advancement/components/tab/criteria/filled_bucket.vue
- app/src/builtin/advancement/components/tab/criteria/fishing_rod_hooked.vue
- app/src/builtin/advancement/components/tab/criteria/inventory_changed.vue
- app/src/builtin/advancement/components/tab/criteria/item_durability_changed.vue
- app/src/builtin/advancement/components/tab/criteria/killed_by_crossbow.vue (RENAME to killed_by_arrow.vue)

### Batch 3 (14)
- app/src/builtin/advancement/components/tab/criteria/kill_mob_near_sculk_catalyst.vue
- app/src/builtin/advancement/components/tab/criteria/levitation.vue
- app/src/builtin/advancement/components/tab/criteria/lightning_strike.vue
- app/src/builtin/advancement/components/tab/criteria/nether_travel.vue
- app/src/builtin/advancement/components/tab/criteria/player_generates_container_loot.vue
- app/src/builtin/advancement/components/tab/criteria/player_hurt_entity.vue
- app/src/builtin/advancement/components/tab/criteria/player_interacted_with_entity.vue
- app/src/builtin/advancement/components/tab/criteria/player_killed_entity.vue
- app/src/builtin/advancement/components/tab/criteria/recipe_crafted.vue
- app/src/builtin/advancement/components/tab/criteria/recipe_unlocked.vue
- app/src/builtin/advancement/components/tab/criteria/ride_entity_in_lava.vue
- app/src/builtin/advancement/components/tab/criteria/shot_crossbow.vue
- app/src/builtin/advancement/components/tab/criteria/slide_down_block.vue
- app/src/builtin/advancement/components/tab/criteria/started_riding.vue

### Batch 4 (13)
- app/src/builtin/advancement/components/tab/criteria/summoned_entity.vue
- app/src/builtin/advancement/components/tab/criteria/tame_animal.vue
- app/src/builtin/advancement/components/tab/criteria/target_hit.vue
- app/src/builtin/advancement/components/tab/criteria/thrown_item_picked_up_by_entity.vue
- app/src/builtin/advancement/components/tab/criteria/thrown_item_picked_up_by_player.vue
- app/src/builtin/advancement/components/tab/criteria/used_ender_eye.vue
- app/src/builtin/advancement/components/tab/criteria/used_totem.vue
- app/src/builtin/advancement/components/tab/criteria/using_item.vue
- app/src/builtin/advancement/components/tab/criteria/villager_trade.vue
- app/src/builtin/advancement/components/tab/criteria/crafter_recipe_crafted.vue (NEW file)
- app/src/builtin/advancement/components/tab/criteria/fall_after_explosion.vue (NEW file)
- app/src/builtin/advancement/components/tab/criteria/player_sheared_equipment.vue (NEW file)
- app/src/builtin/advancement/components/tab/criteria/spear_mobs.vue (NEW file)
