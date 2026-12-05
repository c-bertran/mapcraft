# @s: camera waiting (see wait). The viewers went to the start frame: begin once one of them stands in a loaded chunk.
scoreboard players set #ok MC_Calc 0
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId at @s if loaded ~ ~ ~ run scoreboard players set #ok MC_Calc 1
execute if score #ok MC_Calc matches 1 run function mapcraft:built_in/cutscene/from/begin
