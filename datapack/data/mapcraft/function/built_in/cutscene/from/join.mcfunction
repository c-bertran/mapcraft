# @s: player, MC_CutsceneId and MC_CutsceneNum set by play_from; mapcraft:tmp cs holds the start frame (pose)
tag @s add mapcraft.cutscene.seen
execute unless entity @s[tag=mapcraft.cutscene.viewer] run function mapcraft:built_in/cutscene/enter
function mapcraft:built_in/cutscene/from/goto with storage mapcraft:tmp cs
data modify storage mapcraft:tmp cs.fn set value "on_start"
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs
