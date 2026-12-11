execute if score #t MC_CutsceneTick matches 0..10 run function mapcraft-data:cutscene/77/during
execute if score #t MC_CutsceneTick matches 2 run function #mapcraft-data:on/cutscene/77/event/1
execute if score #t MC_CutsceneTick matches 2..6 run scoreboard players add #span MC_CutsceneTick 1
execute if score #t MC_CutsceneTick matches 2 run function #mapcraft-data:on/cutscene/77/event/2
