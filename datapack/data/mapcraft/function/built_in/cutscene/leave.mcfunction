# @s: viewer. Its camera, when still there, is tagged this (the "last" end mode uses it).
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
execute store result storage mapcraft:tmp cs.pid int 1 run scoreboard players get @s MC_PlayerID
tag @s remove mapcraft.cutscene.viewer
tag @s remove mapcraft.cutscene.seen
tag @s remove mapcraft.cutscene.off
spectate
execute if entity @s[tag=mapcraft.cutscene.gm.survival] run gamemode survival @s
execute if entity @s[tag=mapcraft.cutscene.gm.creative] run gamemode creative @s
execute if entity @s[tag=mapcraft.cutscene.gm.adventure] run gamemode adventure @s
execute if entity @s[tag=mapcraft.cutscene.gm.spectator] run gamemode spectator @s
tag @s remove mapcraft.cutscene.gm.survival
tag @s remove mapcraft.cutscene.gm.creative
tag @s remove mapcraft.cutscene.gm.adventure
tag @s remove mapcraft.cutscene.gm.spectator
data modify storage mapcraft:tmp cs.fn set value "leave"
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs
function mapcraft:built_in/cutscene/home/drop with storage mapcraft:tmp cs
scoreboard players reset @s MC_CutsceneId
scoreboard players reset @s MC_CutsceneNum
data modify storage mapcraft:tmp cs.fn set value "on_end"
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs

