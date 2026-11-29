# Public: the executing player leaves its cutscene now (end mode and end function still apply).
execute unless entity @s[tag=mapcraft.cutscene.viewer] run return fail
scoreboard players operation #id MC_CutsceneId = @s MC_CutsceneId
execute as @e[type=item_display,tag=mapcraft.cutscene.cam] if score @s MC_CutsceneId = #id MC_CutsceneId run tag @s add mapcraft.cutscene.this
function mapcraft:built_in/cutscene/leave
tag @e[type=item_display,tag=mapcraft.cutscene.this] remove mapcraft.cutscene.this
