# MC_Gui >= 1000000000 from a cutscene point dialog: code = 1000000000 + pointid*10 + action, pointid = cutscene*1000 + key number,
# (actor keys: pointid = 100000000 + cutscene*10000 + actor*100 + key number, see drawOverlay in core/gen/cutscene.ts)
# action 1 delete, 2 move to me, 3 teleport, 4 preview. Zone dialogs use 100000 + id*10 + action (ovdialog), far below this range.
scoreboard players set #10 mapcraft.state 10
scoreboard players operation #ova mapcraft.state = @s MC_Gui
scoreboard players operation #ova mapcraft.state %= #10 mapcraft.state
scoreboard players operation #ovg mapcraft.state = @s MC_Gui
scoreboard players remove #ovg mapcraft.state 1000000000
scoreboard players operation #ovg mapcraft.state /= #10 mapcraft.state
execute store result storage mapcraft-editor:ov id int 1 run scoreboard players get #ovg mapcraft.state
function mapcraft-editor:overlay/dialog/cutscene_do with storage mapcraft-editor:ov
