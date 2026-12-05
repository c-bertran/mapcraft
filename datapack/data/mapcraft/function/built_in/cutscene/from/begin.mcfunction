# @s: camera of a play_from instance, its start frame loaded. Replays the ticks before the start, then runs the start tick.
tag @s remove mapcraft.cutscene.from
scoreboard players operation #id MC_CutsceneId = @s MC_CutsceneId
execute if entity @s[tag=mapcraft.cutscene.hold] run forceload remove ~ ~
tag @s remove mapcraft.cutscene.hold
scoreboard players set #cn MC_Calc 0
scoreboard players operation #cs MC_Calc = @s MC_CutsceneActor
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
# Without viewers the one-shot events of the replayed ticks run for nobody; the actors still spawn and move
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run tag @s add mapcraft.cutscene.held
tag @a[tag=mapcraft.cutscene.held] remove mapcraft.cutscene.viewer
function mapcraft:built_in/cutscene/from/catch
tag @a[tag=mapcraft.cutscene.held] add mapcraft.cutscene.viewer
tag @a[tag=mapcraft.cutscene.held] remove mapcraft.cutscene.held
function mapcraft:built_in/cutscene/from/pose
data merge entity @s {teleport_duration:0}
function mapcraft:built_in/cutscene/from/goto with storage mapcraft:tmp cs
# The viewers stand on the camera: view would not attach them
tag @s add mapcraft.cutscene.this
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run spectate @e[type=item_display,tag=mapcraft.cutscene.this,limit=1]
tag @s remove mapcraft.cutscene.this
scoreboard players operation @s MC_CutsceneTick = @s MC_CutsceneActor
scoreboard players remove @s MC_CutsceneTick 1
function mapcraft:built_in/cutscene/tick
