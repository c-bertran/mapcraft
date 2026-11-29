# Public: plays cutscene <id> for the executing player.
#	execute as @a[...] run function mapcraft:cutscene/play {id:<id>}
# Players starting the same cutscene in the same tick watch the same camera.
execute unless entity @s[type=player] run return fail
$execute unless entity @e[type=item_display,tag=mapcraft.cutscene.new,tag=mapcraft.cutscene.n$(id)] run function mapcraft:built_in/cutscene/new {id:$(id)}
$execute unless entity @e[type=item_display,tag=mapcraft.cutscene.new,tag=mapcraft.cutscene.n$(id)] run return fail
$scoreboard players operation @s MC_CutsceneId = @e[type=item_display,tag=mapcraft.cutscene.new,tag=mapcraft.cutscene.n$(id),limit=1] MC_CutsceneId
$scoreboard players set @s MC_CutsceneNum $(id)
function mapcraft:built_in/cutscene/join
