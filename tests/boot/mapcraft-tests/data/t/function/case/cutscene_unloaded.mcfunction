# Use the generator's summon/spawn form outside every loaded chunk.
execute if loaded 100000 -59 100000 run say FAIL:cutscene_unloaded_setup
scoreboard players set #t_unloaded MC_Calc 0
execute store success score #t_unloaded MC_Calc positioned 100000.5 -59 100000.5 rotated 0 0 summon minecraft:item_display run function mapcraft-data:cutscene/77/actor/1/spawn
execute unless loaded 100000 -59 100000 if score #t_unloaded MC_Calc matches 0 run say PASS:cutscene_unloaded_spawn
execute if score #t_unloaded MC_Calc matches 1 run say FAIL:cutscene_unloaded_spawn
