data merge entity @s {NoAI:1b,Silent:1b,Invulnerable:1b,PersistenceRequired:1b,teleport_duration:3}
tag @s add mapcraft.cutscene.actor
scoreboard players operation @s MC_CutsceneId = #id MC_CutsceneId
scoreboard players set @s MC_CutsceneNum 77
scoreboard players set @s MC_CutsceneActor 5
scoreboard players set @s MC_CutsceneTick 0
scoreboard players set @s MC_CutsceneLen 6
tag @s add mapcraft.cutscene.rig.new
execute summon minecraft:block_display run function mapcraft-data:cutscene/77/actor/5/part/body
execute summon minecraft:block_display run function mapcraft-data:cutscene/77/actor/5/part/arm
tag @s remove mapcraft.cutscene.rig.new
