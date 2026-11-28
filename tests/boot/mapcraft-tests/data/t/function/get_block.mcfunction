# villager stands in for the player (empty slot 7 -> air). Table = every item -> block pair of the old unshrunk get_block code, through get_block/item.
fill 0 -62 10 8 -42 14 air
summon villager 6 -50 12 {NoAI:1b,Silent:1b,Tags:["t_gb"]}
setblock 4 -51 12 stone
setblock 4 -50 12 stone
execute positioned 4 -50 12 as @e[tag=t_gb] run function mapcraft_editor:built_in/player/get_block/main {slot:7}
execute if block 4 -50 12 air run say PASS:get_block_empty_slot_clears
execute unless block 4 -50 12 air run say FAIL:get_block_empty_slot_clears
function t:gb_table
execute unless entity @e[tag=t_gb,tag=bad] run say PASS:get_block_table
execute if entity @e[tag=t_gb,tag=bad] run say FAIL:get_block_table
setblock 4 -50 12 stone
execute positioned 4 -50 12 run function mapcraft_editor:built_in/player/get_block/item {id:"minecraft:diamond_sword"}
execute if block 4 -50 12 stone run say PASS:get_block_non_block_ignored
execute unless block 4 -50 12 stone run say FAIL:get_block_non_block_ignored
kill @e[tag=t_gb]
