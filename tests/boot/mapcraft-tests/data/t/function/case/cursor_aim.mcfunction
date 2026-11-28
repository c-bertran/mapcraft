# Cursor 5 blocks along the look, from the player's eyes (armor stand stands in: eyes at 1.7765, looking south). 70.5 + 1.7765 = 72.28 -> block y 72; the old cursor-eye ray gave 71.
kill @e[tag=t_aim]
summon armor_stand 2.5 70.5 6.5 {NoGravity:1b,Invisible:1b,Rotation:[0f,0f],Tags:["t_aim"]}
scoreboard players set @e[tag=t_aim] MC_PlayerID 4444
scoreboard players set @e[tag=t_aim] MC_CursorClick 0
scoreboard players set @e[tag=t_aim] MC_FillBlock 0
execute as @e[tag=t_aim] at @s run function mapcraft_editor:built_in/cursor/summon
execute as @e[tag=t_aim] at @s run function mapcraft_editor:built_in/cursor/tp/5
execute as @e[tag=Cursor,scores={MC_CursorTemp=4444}] store result score @s MC_Calc run data get entity @s Pos[1]
execute as @e[tag=Cursor,scores={MC_CursorTemp=4444}] store result score #t_z MC_Calc run data get entity @s Pos[2] 10
execute if entity @e[tag=Cursor,scores={MC_CursorTemp=4444,MC_Calc=72}] if score #t_z MC_Calc matches 115 run say PASS:cursor_aim_from_eyes
execute unless entity @e[tag=Cursor,scores={MC_CursorTemp=4444,MC_Calc=72}] run say FAIL:cursor_aim_from_eyes
execute unless score #t_z MC_Calc matches 115 run say FAIL:cursor_aim_from_eyes
kill @e[tag=Cursor,scores={MC_CursorTemp=4444}]
kill @e[tag=t_aim]
