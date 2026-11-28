# 13 display entities for a known selection, then none after clear (marker stands in for the player)
kill @e[tag=t_pl]
kill @e[tag=mapcraft.sel.4243]
summon marker 1 70 1 {Tags:["t_pl"]}
scoreboard players set @e[tag=t_pl] MC_PlayerID 4243
scoreboard players set @e[tag=t_pl] MC_CursorX1 4
scoreboard players set @e[tag=t_pl] MC_CursorX2 2
scoreboard players set @e[tag=t_pl] MC_CursorY1 70
scoreboard players set @e[tag=t_pl] MC_CursorY2 72
scoreboard players set @e[tag=t_pl] MC_CursorZ1 3
scoreboard players set @e[tag=t_pl] MC_CursorZ2 3
execute as @e[tag=t_pl] at @s run function mapcraft_editor:built_in/box/selection
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.sel.4243]
execute if score #t_n MC_Calc matches 13 run say PASS:sel_box_spawn
execute unless score #t_n MC_Calc matches 13 run say FAIL:sel_box_spawn
execute as @e[tag=t_pl] at @s run function mapcraft_editor:built_in/box/selection
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.sel.4243]
execute unless score #t_n MC_Calc matches 13 run say FAIL:sel_box_spawn
execute as @e[tag=t_pl] at @s run function mapcraft_editor:built_in/box/clear
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.sel.4243]
execute if score #t_n MC_Calc matches 0 run say PASS:sel_box_clear
execute unless score #t_n MC_Calc matches 0 run say FAIL:sel_box_clear
kill @e[tag=t_pl]
