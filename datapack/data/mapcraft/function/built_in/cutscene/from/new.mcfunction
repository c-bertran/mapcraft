# Camera of a play_from instance: never tagged new, so play does not join it
$summon item_display ~ ~ ~ {Tags:["mapcraft.cutscene.cam","mapcraft.cutscene.from","mapcraft.cutscene.fresh","mapcraft.cutscene.n$(id)"],teleport_duration:3}
scoreboard players add #next MC_CutsceneId 1
$execute as @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n$(id)] run function mapcraft:built_in/cutscene/init {id:$(id)}
