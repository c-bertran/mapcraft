# First cutscene of this player: keep its exact place and game mode for the end
tag @s add mapcraft.cutscene.viewer
execute store result storage mapcraft:tmp cs.pid int 1 run scoreboard players get @s MC_PlayerID
function mapcraft:built_in/cutscene/home/save with storage mapcraft:tmp cs
tag @s[gamemode=survival] add mapcraft.cutscene.gm.survival
tag @s[gamemode=creative] add mapcraft.cutscene.gm.creative
tag @s[gamemode=adventure] add mapcraft.cutscene.gm.adventure
tag @s[gamemode=spectator] add mapcraft.cutscene.gm.spectator
gamemode spectator @s
