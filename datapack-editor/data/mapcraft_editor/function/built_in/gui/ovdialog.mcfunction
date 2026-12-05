execute if score @s MC_Gui matches 1000000000.. run return run function mapcraft_editor:built_in/gui/ovdialog_cutscene
# MC_Gui 100000..999999999 from an overlay dialog (>= 1000000000: ovdialog_cutscene): code = 100000 + id*10 + action (1 once on, 2 once off, 3 edit zone, 4 teleport, 5 ask to delete, 6 delete)
scoreboard players set #10 mapcraft.state 10
scoreboard players operation #ova mapcraft.state = @s MC_Gui
scoreboard players operation #ova mapcraft.state %= #10 mapcraft.state
scoreboard players operation #ovg mapcraft.state = @s MC_Gui
scoreboard players remove #ovg mapcraft.state 100000
scoreboard players operation #ovg mapcraft.state /= #10 mapcraft.state
execute store result storage mapcraft_editor:ov id int 1 run scoreboard players get #ovg mapcraft.state
execute if score #ova mapcraft.state matches 1..2 run function mapcraft_editor:sync/sent
execute if score #ova mapcraft.state matches 1 run tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" set-once "},{"score":{"name":"#ovg","objective":"mapcraft.state"}},{"text":" true"},{"text":" sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
execute if score #ova mapcraft.state matches 2 run tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" set-once "},{"score":{"name":"#ovg","objective":"mapcraft.state"}},{"text":" false"},{"text":" sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
execute if score #ova mapcraft.state matches 3 run function mapcraft_editor:overlay/dialog/trigger_edit_open with storage mapcraft_editor:ov
execute if score #ova mapcraft.state matches 4 run function mapcraft_editor:overlay/dialog/trigger_tp with storage mapcraft_editor:ov

# Delete: 5 opens the confirmation, whose "yes" sends code + 1 (6)
scoreboard players operation #ovc mapcraft.state = @s MC_Gui
scoreboard players add #ovc mapcraft.state 1
execute store result storage mapcraft_editor:ov c6 int 1 run scoreboard players get #ovc mapcraft.state
execute if score #ova mapcraft.state matches 5 run function mapcraft_editor:overlay/dialog/trigger_delete with storage mapcraft_editor:ov
execute if score #ova mapcraft.state matches 6 run function mapcraft_editor:sync/sent
execute if score #ova mapcraft.state matches 6 run tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" delete "},{"score":{"name":"#ovg","objective":"mapcraft.state"}},{"text":" sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
