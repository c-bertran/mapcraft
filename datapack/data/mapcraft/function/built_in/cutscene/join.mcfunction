# @s: player, MC_CutsceneId and MC_CutsceneNum set by play
tag @s add mapcraft.cutscene.seen
execute unless entity @s[tag=mapcraft.cutscene.viewer] run function mapcraft:built_in/cutscene/enter
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
data modify storage mapcraft:tmp cs.fn set value "goto"
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs
data modify storage mapcraft:tmp cs.fn set value "on_start"
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs

