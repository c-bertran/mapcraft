# Cutscene player without players: the camera of cutscene 77 (map data generated, see tests/boot/cutscene-fixture.ts) plays its frames, then goes
execute positioned 0.5 -59 0.5 run function mapcraft:built_in/cutscene/new {id:77}
execute if entity @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=-100,MC_CutsceneLen=10}] run say PASS:cutscene_new
execute unless entity @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=-100,MC_CutsceneLen=10}] run say FAIL:cutscene_new
# No map data for this id: no camera stays
execute positioned 0.5 -59 0.5 run function mapcraft:built_in/cutscene/new {id:999}
execute unless entity @e[tag=mapcraft.cutscene.n999] run say PASS:cutscene_unknown
execute if entity @e[tag=mapcraft.cutscene.n999] run say FAIL:cutscene_unknown
# Only players watch
summon marker 0.5 -59 0.5 {Tags:["t_cs"]}
execute store success score #t_c MC_Calc as @e[tag=t_cs] run function mapcraft:cutscene/play {id:77}
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.cutscene.n77]
execute if score #t_c MC_Calc matches 0 if score #t_n MC_Calc matches 1 run say PASS:cutscene_player_only
execute unless score #t_c MC_Calc matches 0 run say FAIL:cutscene_player_only
execute unless score #t_n MC_Calc matches 1 run say FAIL:cutscene_player_only
kill @e[tag=t_cs]
# The "origin" end puts the viewer back exactly (any entity works for the check)
summon armor_stand 5.25 -59 6.75 {Tags:["t_cs_home"],NoGravity:1b,Rotation:[33.5f,-12.25f]}
data modify storage mapcraft:tmp cs.pid set value 990
execute as @e[tag=t_cs_home] run function mapcraft:built_in/cutscene/home/save with storage mapcraft:tmp cs
# Players carry Dimension, this test entity does not
data modify storage mapcraft:cutscene home.p990.d set value "minecraft:overworld"
tp @e[tag=t_cs_home] 9 -59 9 0 0
execute as @e[tag=t_cs_home] run function mapcraft:built_in/cutscene/home/load
execute positioned 5.25 -59 6.75 if entity @e[tag=t_cs_home,distance=..0.001,y_rotation=33.5,x_rotation=-12.25] run say PASS:cutscene_home
execute positioned 5.25 -59 6.75 unless entity @e[tag=t_cs_home,distance=..0.001,y_rotation=33.5,x_rotation=-12.25] run say FAIL:cutscene_home
function mapcraft:built_in/cutscene/home/drop with storage mapcraft:tmp cs
kill @e[tag=t_cs_home]
