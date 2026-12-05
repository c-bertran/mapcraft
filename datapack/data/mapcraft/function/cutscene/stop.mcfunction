# Public: the executing player leaves its cutscene now (end mode and end function still apply).
# When no one else watches that instance, it ends too: camera and actors are removed at once.
execute unless entity @s[tag=mapcraft.cutscene.viewer] run return fail
scoreboard players operation #id MC_CutsceneId = @s MC_CutsceneId
scoreboard players operation #stop MC_CutsceneId = @s MC_CutsceneId
execute as @e[type=item_display,tag=mapcraft.cutscene.cam] if score @s MC_CutsceneId = #id MC_CutsceneId run tag @s add mapcraft.cutscene.this
function mapcraft:built_in/cutscene/leave
tag @e[type=item_display,tag=mapcraft.cutscene.this] remove mapcraft.cutscene.this
# The end functions run by leave may have played another cutscene: count from the saved id.
scoreboard players operation #id MC_CutsceneId = #stop MC_CutsceneId
scoreboard players set #left MC_Calc 0
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run scoreboard players add #left MC_Calc 1
execute if score #left MC_Calc matches 0 as @e[type=item_display,tag=mapcraft.cutscene.cam] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run function mapcraft:built_in/cutscene/finish
