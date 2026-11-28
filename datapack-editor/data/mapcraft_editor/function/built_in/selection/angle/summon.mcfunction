# Summon angle
	execute as @e[tag=EntityEdition,tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_White",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Corner","CornerOne"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_White",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Corner","CornerTwo"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_White",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Corner","CornerThree"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_White",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Corner","CornerFour"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_White",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Corner","CornerFive"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_White",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","Corner","CornerSix"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

# Copy player ID to the entity
	scoreboard players operation @e[tag=Corner] MC_CursorTemp = @p[distance=0] MC_PlayerID
