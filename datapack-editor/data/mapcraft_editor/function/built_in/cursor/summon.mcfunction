# Wireframe cube from the resource pack (assets/minecraft/items/glass.json picks it by custom_model_data); plain glass without the pack
summon minecraft:item_display ~ ~ ~ {item:{id:"minecraft:glass",count:1,components:{"minecraft:custom_model_data":{strings:["mapcraft:cursor"]}}},Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Cursor","Allowed_Movement","CheckIsMove"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0.5f,0f],scale:[1f,1f,1f]}}

# Add color code for cursor
execute if score @s MC_CursorClick matches 0 run tag @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01] add One
execute if score @s MC_CursorClick matches 1 run tag @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01] add Two
execute if score @s MC_CursorClick matches 4 run tag @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01] add Copy

# Add correct tag to Cursor One
execute if score @s MC_FillBlock matches 0 run tag @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01] add DrawAll
execute if score @s MC_FillBlock matches 1 run tag @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01] add DrawAir
execute if score @s MC_FillBlock matches 2 run tag @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01] add DrawBlock

# Copy player ID to the entity
scoreboard players operation @e[tag=Cursor,tag=Allowed_Movement,distance=..0.01,limit=1] MC_CursorTemp = @s MC_PlayerID

scoreboard players reset @s MC_CursorShape
function mapcraft_editor:built_in/cursor/width_draw

# Specific rule for team
execute if entity @s[tag=Select] run team join MC_Blue @e[tag=Cursor,tag=One,limit=1,distance=..0.01]
execute if entity @s[tag=Draw] run team join MC_Purple @e[tag=Cursor,tag=One,limit=1,distance=..0.01]
execute if entity @s[tag=Trigger] run team join MC_Green @e[tag=Cursor,tag=One,limit=1,distance=..0.01]
execute if entity @s[tag=Cutscene] run team join MC_Yellow @e[tag=Cursor,tag=One,limit=1,distance=..0.01]

execute if entity @s[tag=Select] run team join MC_Yellow @e[tag=Cursor,tag=Two,limit=1,distance=..0.01]
execute if entity @s[tag=Copy] run team join MC_DarkBlue @e[tag=Cursor,tag=Copy,limit=1,distance=..0.01]

team join MC_NoClip @s
