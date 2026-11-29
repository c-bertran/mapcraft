# @s: new camera. The map data init loads the frames, sets MC_CutsceneLen and tags it ok.
scoreboard players operation @s MC_CutsceneId = #next MC_CutsceneId
$scoreboard players set @s MC_CutsceneNum $(id)
# Negative: waiting (5 s at most) for the chunk of the first frame, see wait
scoreboard players set @s MC_CutsceneTick -100
$data modify storage mapcraft:tmp cs set value {id:$(id),fn:"init"}
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs
# The viewers leave for the first frame, which may be far: keep this chunk loaded until the camera
# follows them (wait), unless the map already keeps it
execute if entity @s[tag=mapcraft.cutscene.ok] store success score @s MC_Calc run forceload add ~ ~
execute if score @s MC_Calc matches 1 run tag @s add mapcraft.cutscene.hold
execute unless entity @s[tag=mapcraft.cutscene.ok] run kill @s
