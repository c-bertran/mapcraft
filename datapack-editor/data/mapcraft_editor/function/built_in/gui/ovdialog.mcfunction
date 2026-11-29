# MC_Gui >= 100000 from an overlay dialog: code = 100000 + id*10 + action (1 once on, 2 once off, 3 edit zone, 4 teleport)
scoreboard players set #10 mapcraft.state 10
scoreboard players operation #ova mapcraft.state = @s MC_Gui
scoreboard players operation #ova mapcraft.state %= #10 mapcraft.state
scoreboard players operation #ovg mapcraft.state = @s MC_Gui
scoreboard players remove #ovg mapcraft.state 100000
scoreboard players operation #ovg mapcraft.state /= #10 mapcraft.state
execute store result storage mapcraft_editor:ov id int 1 run scoreboard players get #ovg mapcraft.state
execute if score #ova mapcraft.state matches 1..2 run function mapcraft_editor:sync/sent
execute if score #ova mapcraft.state matches 1 run tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" set-once "},{"score":{"name":"#ovg","objective":"mapcraft.state"}},{"text":" true"},{"text":" sync:"},{"score":{"name":"#sent","objective":"mapcraft.sync"}}]
execute if score #ova mapcraft.state matches 2 run tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" set-once "},{"score":{"name":"#ovg","objective":"mapcraft.state"}},{"text":" false"},{"text":" sync:"},{"score":{"name":"#sent","objective":"mapcraft.sync"}}]
execute if score #ova mapcraft.state matches 3 run function mapcraft_editor:overlay/dialog/trigger_edit_open with storage mapcraft_editor:ov
execute if score #ova mapcraft.state matches 4 run function mapcraft_editor:overlay/dialog/trigger_tp with storage mapcraft_editor:ov
