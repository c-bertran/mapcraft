# Summon angle
	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_Red",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","CornerOne"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_Red",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","CornerTwo"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_Red",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","CornerThree"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_Red",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","CornerFour"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_Red",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","CornerFive"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_Red",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","CornerSix"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}

	execute as @e[tag=EntityEdition,tag=Cursor,tag=Copy] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run execute at @s run summon minecraft:block_display ~ ~ ~ {Team:"MC_LigthYellow",block_state:"minecraft:glass",Glowing:1b,Tags:["mapcraft.editor","EntityEdition","CornerCopy","Extremum"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}
	
# Copy player ID to the entity
	scoreboard players operation @e[tag=CornerCopy,distance=..1] MC_CursorTemp = @p[distance=0] MC_PlayerID
