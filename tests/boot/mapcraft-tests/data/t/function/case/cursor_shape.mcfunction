# Cursor follows the brush: real summon + width_draw (run every tick) as a Draw-mode stand-in player, then a width change, then leaving Draw
kill @e[tag=t_shape]
summon marker 2 70 9 {Tags:["t_shape","Draw"]}
scoreboard players set @e[tag=t_shape] MC_PlayerID 4545
scoreboard players set @e[tag=t_shape] MC_CursorClick 0
scoreboard players set @e[tag=t_shape] MC_FillBlock 0
scoreboard players set @e[tag=t_shape] MC_BrushType 2
scoreboard players set @e[tag=t_shape] MC_BrushWidth 7
execute as @e[tag=t_shape] at @s run function mapcraft-editor:built_in/cursor/summon
execute if entity @e[type=item_display,tag=Cursor,tag=One,scores={MC_CursorTemp=4545},nbt={item:{components:{"minecraft:custom_model_data":{strings:["mapcraft:brush/diamond_7"]}}},transformation:{scale:[7f,7f,7f]}}] run say PASS:cursor_shape_summon
execute unless entity @e[type=item_display,tag=Cursor,tag=One,scores={MC_CursorTemp=4545},nbt={item:{components:{"minecraft:custom_model_data":{strings:["mapcraft:brush/diamond_7"]}}},transformation:{scale:[7f,7f,7f]}}] run say FAIL:cursor_shape_summon
scoreboard players set @e[tag=t_shape] MC_BrushType 0
scoreboard players set @e[tag=t_shape] MC_BrushWidth 3
execute as @e[tag=t_shape] at @s run function mapcraft-editor:built_in/cursor/width_draw
execute if entity @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4545},nbt={item:{components:{"minecraft:custom_model_data":{strings:["mapcraft:brush/sphere_3"]}}},transformation:{scale:[3f,3f,3f],translation:[0f,1.5f,0f]}}] run say PASS:cursor_shape_change
execute unless entity @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4545},nbt={item:{components:{"minecraft:custom_model_data":{strings:["mapcraft:brush/sphere_3"]}}},transformation:{scale:[3f,3f,3f],translation:[0f,1.5f,0f]}}] run say FAIL:cursor_shape_change
tag @e[tag=t_shape] remove Draw
execute as @e[tag=t_shape] at @s run function mapcraft-editor:built_in/cursor/width_draw
execute if entity @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4545},nbt={item:{components:{"minecraft:custom_model_data":{strings:["mapcraft:cursor"]}}},transformation:{scale:[1f,1f,1f]}}] run say PASS:cursor_shape_one_block
execute unless entity @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4545},nbt={item:{components:{"minecraft:custom_model_data":{strings:["mapcraft:cursor"]}}},transformation:{scale:[1f,1f,1f]}}] run say FAIL:cursor_shape_one_block
kill @e[tag=Cursor,scores={MC_CursorTemp=4545}]
kill @e[tag=t_shape]
