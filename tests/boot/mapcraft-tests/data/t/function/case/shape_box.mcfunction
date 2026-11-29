# Shape preview over a known selection (marker stands in for the player): 12 / 20 / 24 bars for Wire / Wall / Curb, through block centres, none after clear
kill @e[tag=t_shp]
kill @e[tag=mapcraft.shape.4246]
summon marker 1 70 1 {Tags:["t_shp"]}
scoreboard players set @e[tag=t_shp] MC_PlayerID 4246
scoreboard players set @e[tag=t_shp] MC_CursorX1 4
scoreboard players set @e[tag=t_shp] MC_CursorX2 2
scoreboard players set @e[tag=t_shp] MC_CursorY1 70
scoreboard players set @e[tag=t_shp] MC_CursorY2 72
scoreboard players set @e[tag=t_shp] MC_CursorZ1 3
scoreboard players set @e[tag=t_shp] MC_CursorZ2 6
scoreboard players set @e[tag=t_shp] MC_FillShape 2
execute as @e[tag=t_shp] at @s run function mapcraft_editor:built_in/box/shape
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.shape.4246]
execute if score #t_n MC_Calc matches 12 run say PASS:shape_box_wire
execute unless score #t_n MC_Calc matches 12 run say FAIL:shape_box_wire
# Wire bars all start on the centre of an edge block: x 2.5 or 4.5
execute as @e[type=block_display,tag=mapcraft.shape.4246] store result score @s MC_Calc run data get entity @s Pos[0] 10
execute store result score #t_a MC_Calc if entity @e[type=block_display,tag=mapcraft.shape.4246,scores={MC_Calc=25}]
execute store result score #t_b MC_Calc if entity @e[type=block_display,tag=mapcraft.shape.4246,scores={MC_Calc=45}]
scoreboard players operation #t_a MC_Calc += #t_b MC_Calc
execute if score #t_a MC_Calc matches 12 run say PASS:shape_box_centre
execute unless score #t_a MC_Calc matches 12 run say FAIL:shape_box_centre
scoreboard players set @e[tag=t_shp] MC_FillShape 1
execute as @e[tag=t_shp] at @s run function mapcraft_editor:built_in/box/shape
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.shape.4246]
execute if score #t_n MC_Calc matches 20 run say PASS:shape_box_wall
execute unless score #t_n MC_Calc matches 20 run say FAIL:shape_box_wall
scoreboard players set @e[tag=t_shp] MC_FillShape 0
execute as @e[tag=t_shp] at @s run function mapcraft_editor:built_in/box/shape
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.shape.4246]
execute if score #t_n MC_Calc matches 24 run say PASS:shape_box_curb
execute unless score #t_n MC_Calc matches 24 run say FAIL:shape_box_curb
# [Hide] removes the preview
tag @e[tag=t_shp] add mapcraft.shape.off
execute as @e[tag=t_shp] at @s run function mapcraft_editor:built_in/box/shape
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.shape.4246]
execute if score #t_n MC_Calc matches 0 run say PASS:shape_box_hidden
execute unless score #t_n MC_Calc matches 0 run say FAIL:shape_box_hidden
tag @e[tag=t_shp] remove mapcraft.shape.off
execute as @e[tag=t_shp] at @s run function mapcraft_editor:built_in/box/shape
execute as @e[tag=t_shp] at @s run function mapcraft_editor:built_in/box/clear
execute store result score #t_n MC_Calc if entity @e[tag=mapcraft.shape.4246]
execute if score #t_n MC_Calc matches 0 run say PASS:shape_box_clear
execute unless score #t_n MC_Calc matches 0 run say FAIL:shape_box_clear
kill @e[tag=t_shp]
