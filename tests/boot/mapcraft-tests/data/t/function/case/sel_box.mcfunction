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
# Bars sit on block faces (x 2.0/5.0, z 3.0/4.0), not shifted +0.5 like integer summon coordinates
execute as @e[type=block_display,tag=mapcraft.sel.4243] store result score @s MC_Calc run data get entity @s Pos[0] 10
execute store result score #t_a MC_Calc if entity @e[type=block_display,tag=mapcraft.sel.4243,scores={MC_Calc=20}]
execute store result score #t_b MC_Calc if entity @e[type=block_display,tag=mapcraft.sel.4243,scores={MC_Calc=50}]
scoreboard players operation #t_a MC_Calc += #t_b MC_Calc
execute as @e[type=block_display,tag=mapcraft.sel.4243] store result score @s MC_Calc run data get entity @s Pos[2] 10
execute store result score #t_b MC_Calc if entity @e[type=block_display,tag=mapcraft.sel.4243,scores={MC_Calc=30}]
scoreboard players operation #t_a MC_Calc += #t_b MC_Calc
execute store result score #t_b MC_Calc if entity @e[type=block_display,tag=mapcraft.sel.4243,scores={MC_Calc=40}]
scoreboard players operation #t_a MC_Calc += #t_b MC_Calc
execute if score #t_a MC_Calc matches 24 run say PASS:sel_box_align
execute unless score #t_a MC_Calc matches 24 run say FAIL:sel_box_align
execute as @e[tag=t_pl] at @s run function mapcraft_editor:built_in/box/selection
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.sel.4243]
execute unless score #t_n MC_Calc matches 13 run say FAIL:sel_box_spawn
execute as @e[tag=t_pl] at @s run function mapcraft_editor:built_in/box/clear
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.sel.4243]
execute if score #t_n MC_Calc matches 0 run say PASS:sel_box_clear
execute unless score #t_n MC_Calc matches 0 run say FAIL:sel_box_clear
kill @e[tag=t_pl]
