data merge entity @s {ShowArms:1b}
data merge entity @s {NoAI:1b,Silent:1b,Invulnerable:1b,PersistenceRequired:1b}
tag @s add mapcraft.cutscene.actor
scoreboard players operation @s MC_CutsceneId = #id MC_CutsceneId
scoreboard players set @s MC_CutsceneNum 77
scoreboard players set @s MC_CutsceneActor 3
scoreboard players set @s MC_CutsceneTick 0
scoreboard players set @s MC_CutsceneLen 10
