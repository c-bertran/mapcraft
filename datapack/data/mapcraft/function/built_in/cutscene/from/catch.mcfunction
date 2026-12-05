# @s: camera. Replays tick #cn (MC_Calc) up to #cs: moves the actors spawned before, then spawns those of this tick.
execute if score #cn MC_Calc >= #cs MC_Calc run return 0
execute if score #cn MC_Calc matches 1.. as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run function mapcraft:built_in/cutscene/actor/tick
execute store result storage mapcraft:tmp cs.t int 1 run scoreboard players get #cn MC_Calc
function mapcraft:built_in/cutscene/from/spawn with storage mapcraft:tmp cs
scoreboard players add #cn MC_Calc 1
function mapcraft:built_in/cutscene/from/catch
