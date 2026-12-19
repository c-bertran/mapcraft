scoreboard players set @s MC_NpcIdle 0
execute if score @s MC_NpcN matches ..1 run return run scoreboard players set @s MC_NpcSel 0
scoreboard players operation @s MC_NpcSel += @s MC_NpcN
scoreboard players operation @s MC_NpcSel %= @s MC_NpcN
playsound minecraft:ui.button.click master @s ~ ~ ~ 0.3 1.6
function mapcraft:npc/conv/view
