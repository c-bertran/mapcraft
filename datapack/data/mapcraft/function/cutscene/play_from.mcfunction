# Public: plays cutscene <id> for the executing player from tick <t> (t < 0 is 0; past the end, it ends at once).
#	execute as @a[...] run function mapcraft:cutscene/play_from {id:<id>,t:<tick>}
# Each call has its own camera: unlike play, players starting in the same tick do not share it.
execute unless entity @s[type=player] run return fail
$scoreboard players set #cs MC_Calc $(t)
$execute if score #cs MC_Calc matches ..0 run return run function mapcraft:cutscene/play {id:$(id)}
$function mapcraft:built_in/cutscene/from/new {id:$(id)}
$execute unless entity @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n$(id)] run return fail
$scoreboard players operation @s MC_CutsceneId = @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n$(id),limit=1] MC_CutsceneId
$scoreboard players set @s MC_CutsceneNum $(id)
$execute as @e[type=item_display,tag=mapcraft.cutscene.fresh,tag=mapcraft.cutscene.n$(id)] run function mapcraft:built_in/cutscene/from/start
function mapcraft:built_in/cutscene/from/join
