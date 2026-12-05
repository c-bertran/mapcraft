# play_from needs a player: its shared path (from/new, start, begin) runs here on a camera made by hand, as the wait would.
# t=4: the camera and the actor of cutscene 77 are at frame 4 (the actor lives for ticks 0..8)
scoreboard players set #cs MC_Calc 4
execute positioned 0.5 -59 0.5 run function mapcraft:built_in/cutscene/from/new {id:77}
execute as @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n77] run function mapcraft:built_in/cutscene/from/start
execute as @e[type=item_display,tag=mapcraft.cutscene.n77,limit=1] at @s run function mapcraft:built_in/cutscene/from/begin
execute store result score #t_x MC_Calc run data get entity @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,limit=1] Pos[0] 10
execute store result score #t_a MC_Calc run data get entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=1},limit=1] Pos[0] 10
execute if entity @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=4}] if score #t_x MC_Calc matches 25 if score #t_a MC_Calc matches 55 run say PASS:cutscene_from
execute unless entity @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=4}] run say FAIL:cutscene_from_tick
execute unless score #t_x MC_Calc matches 25 run say FAIL:cutscene_from_camera
execute unless score #t_a MC_Calc matches 55 run say FAIL:cutscene_from_actor
# the state of actor 3 at tick 2 was applied by the catch-up
scoreboard players set #t_s MC_Calc 0
execute store result score #t_s MC_Calc run data get entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=3},limit=1] Pose.RightArm[0]
execute if score #t_s MC_Calc matches -90 run say PASS:cutscene_from_state
execute unless score #t_s MC_Calc matches -90 run say FAIL:cutscene_from_state
execute as @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,limit=1] at @s run function t:case/cutscene_from_stop
# t=9: actor 2 ended at tick 4 and is not spawned, actor 1 is there
scoreboard players set #cs MC_Calc 9
execute positioned 0.5 -59 0.5 run function mapcraft:built_in/cutscene/from/new {id:77}
execute as @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n77] run function mapcraft:built_in/cutscene/from/start
execute as @e[type=item_display,tag=mapcraft.cutscene.n77,limit=1] at @s run function mapcraft:built_in/cutscene/from/begin
execute unless entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=2}] if entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=1}] if entity @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=9}] run say PASS:cutscene_from_ended
execute if entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=2}] run say FAIL:cutscene_from_ended
execute as @e[type=item_display,tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,limit=1] at @s run function t:case/cutscene_from_stop
# t past the end: the instance ends at once
scoreboard players set #cs MC_Calc 500
execute positioned 0.5 -59 0.5 run function mapcraft:built_in/cutscene/from/new {id:77}
execute as @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n77] run function mapcraft:built_in/cutscene/from/start
execute as @e[type=item_display,tag=mapcraft.cutscene.n77,limit=1] at @s run function mapcraft:built_in/cutscene/from/begin
execute unless entity @e[tag=mapcraft.cutscene.n77] unless entity @e[tag=mapcraft.cutscene.actor] unless data storage mapcraft:cutscene frames.c77 run say PASS:cutscene_from_past
execute if entity @e[tag=mapcraft.cutscene.n77] run say FAIL:cutscene_from_past
