# Real cursor summon (item_display): it must get its owner id and the One tag. distance=0 never matches a display entity on 26.3.
kill @e[tag=t_own]
summon marker 2 70 2 {Tags:["t_own"]}
scoreboard players set @e[tag=t_own] MC_PlayerID 4343
scoreboard players set @e[tag=t_own] MC_CursorClick 0
scoreboard players set @e[tag=t_own] MC_FillBlock 0
execute as @e[tag=t_own] at @s run function mapcraft-editor:built_in/cursor/summon
execute if entity @e[tag=Cursor,tag=One,scores={MC_CursorTemp=4343}] run say PASS:cursor_owner
execute unless entity @e[tag=Cursor,tag=One,scores={MC_CursorTemp=4343}] run say FAIL:cursor_owner
execute if entity @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4343},nbt={item:{id:"minecraft:glass",components:{"minecraft:custom_model_data":{strings:["mapcraft:cursor"]}}}}] run say PASS:cursor_wireframe_item
execute unless entity @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4343},nbt={item:{id:"minecraft:glass",components:{"minecraft:custom_model_data":{strings:["mapcraft:cursor"]}}}}] run say FAIL:cursor_wireframe_item
kill @e[tag=Cursor,scores={MC_CursorTemp=4343}]
kill @e[tag=t_own]
