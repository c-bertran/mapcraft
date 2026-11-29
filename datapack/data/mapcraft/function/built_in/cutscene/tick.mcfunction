# @s: camera, at its position before this tick's frame
tag @s remove mapcraft.cutscene.new
scoreboard players operation #id MC_CutsceneId = @s MC_CutsceneId
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
execute if score @s MC_CutsceneTick matches ..-1 run return run function mapcraft:built_in/cutscene/wait
scoreboard players add @s MC_CutsceneTick 1
execute if score @s MC_CutsceneTick > @s MC_CutsceneLen run return run function mapcraft:built_in/cutscene/finish
scoreboard players operation #t MC_CutsceneTick = @s MC_CutsceneTick
execute store result storage mapcraft:tmp cs.t int 1 run scoreboard players get @s MC_CutsceneTick
function mapcraft:built_in/cutscene/frame with storage mapcraft:tmp cs
tag @s add mapcraft.cutscene.this
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run function mapcraft:built_in/cutscene/view
tag @s remove mapcraft.cutscene.this
