# Camera of a new instance, summoned where the first viewer stands (a loaded chunk); see tick for its life
$summon item_display ~ ~ ~ {Tags:["mapcraft.cutscene.cam","mapcraft.cutscene.new","mapcraft.cutscene.n$(id)"],teleport_duration:3}
scoreboard players add #next MC_CutsceneId 1
$execute as @e[type=item_display,tag=mapcraft.cutscene.new,tag=mapcraft.cutscene.n$(id)] run function mapcraft:built_in/cutscene/init {id:$(id)}
