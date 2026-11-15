# villager stands in for the player; see gen.mjs. Table = every item -> block pair of the unshrunk get_block code.
fill 0 -62 10 8 -42 14 air
summon villager 6 -50 12 {NoAI:1b,Silent:1b,Tags:["t_gb"]}
setblock 4 -51 12 stone
setblock 4 -50 12 stone
execute as @e[tag=t_gb] positioned 4 -50 12 run function t:gb_adapter
execute if block 4 -50 12 air run say PASS:get_block_empty_slot_clears
execute unless block 4 -50 12 air run say FAIL:get_block_empty_slot_clears
function t:gb_table
execute unless entity @e[tag=t_gb,tag=bad] run say PASS:get_block_table
execute if entity @e[tag=t_gb,tag=bad] run say FAIL:get_block_table
kill @e[tag=t_gb]
