## Mapcraft editor: shared objectives (MC_Calc, MC_PlayerID) are created by mapcraft:install/install

	scoreboard objectives add MC_PlayerTargetX dummy
	scoreboard objectives add MC_PlayerTargetY dummy
	scoreboard objectives add MC_PlayerTargetZ dummy
# Moving entity
	scoreboard objectives add MC_IsMove dummy
	scoreboard objectives add MC_IsMoveNewX dummy
	scoreboard objectives add MC_IsMoveNewY dummy
	scoreboard objectives add MC_IsMoveNewZ dummy
	scoreboard objectives add MC_IsMoveOldX dummy
	scoreboard objectives add MC_IsMoveOldY dummy
	scoreboard objectives add MC_IsMoveOldZ dummy
# Cursor
	# Click
		scoreboard objectives add MC_CursorClick dummy
	# Distance
		scoreboard objectives add MC_CursorDist dummy
	# Position
		scoreboard objectives add MC_CursorTemp dummy
		scoreboard objectives add MC_CursorX1 dummy
		scoreboard objectives add MC_CursorY1 dummy
		scoreboard objectives add MC_CursorZ1 dummy
		scoreboard objectives add MC_CursorX2 dummy
		scoreboard objectives add MC_CursorY2 dummy
		scoreboard objectives add MC_CursorZ2 dummy
	# Volume
		scoreboard objectives add MC_Volume dummy
		scoreboard objectives add MC_VolumeX dummy
		scoreboard objectives add MC_VolumeY dummy
		scoreboard objectives add MC_VolumeZ dummy
	# Drawing
		scoreboard objectives add MC_BrushWidth dummy
		scoreboard objectives add MC_BrushType dummy
	# Fill
		scoreboard objectives add MC_Progress dummy
		scoreboard objectives add MC_DirectionX dummy
		scoreboard objectives add MC_DirectionY dummy
		scoreboard objectives add MC_DirectionZ dummy
		scoreboard objectives add MC_Fill dummy
		scoreboard objectives add MC_FillTempX dummy
		scoreboard objectives add MC_FillTempY dummy
		scoreboard objectives add MC_FillCompareX dummy
		scoreboard objectives add MC_FillCompareY dummy
		scoreboard objectives add MC_FillID dummy
		scoreboard objectives add MC_FillType dummy
		scoreboard objectives add MC_FillBlock dummy
		scoreboard objectives add MC_FillShape dummy
	# Copy
		scoreboard objectives add MC_CopySTAngle dummy
		scoreboard objectives add MC_EditorSlot dummy
		scoreboard objectives add MC_CursorShape dummy
		scoreboard objectives add MC_TriggerEdit dummy
		scoreboard objectives add MC_CopyCPAngle dummy
		scoreboard objectives add MC_CopyTheta dummy
		scoreboard objectives add MC_CopyX1 dummy
		scoreboard objectives add MC_CopyX2 dummy
		scoreboard objectives add MC_CopyY1 dummy
		scoreboard objectives add MC_CopyY2 dummy
		scoreboard objectives add MC_CopyZ1 dummy
		scoreboard objectives add MC_CopyZ2 dummy
		scoreboard objectives add MC_CopyVolumeX dummy
		scoreboard objectives add MC_CopyVolumeY dummy
		scoreboard objectives add MC_CopyVolumeZ dummy
		scoreboard objectives add MC_CopyTurn dummy
		scoreboard objectives add MC_CopyXLength dummy
		scoreboard objectives add MC_CopyZLength dummy
		scoreboard objectives add MC_CopyTransX dummy
		scoreboard objectives add MC_CopyTransY dummy
		scoreboard objectives add MC_CopyTransZ dummy
		scoreboard objectives add MC_CopyPointX dummy
		scoreboard objectives add MC_CopyPointY dummy
		scoreboard objectives add MC_CopyPointZ dummy
	scoreboard objectives add MC_Gui trigger

# Miscellaneous
	# Forceload
		forceload add 0 0 0 0
	# Tags
		tag @e[type=player] add Select
		tag @e[type=player] remove Draw
		tag @e[type=player] remove MC_Edit
		tag @e[type=player] remove Copy
		tag @e[type=player] remove CopyZoneCreate
	# Bossbar
		bossbar add mapcraft_editor:progress {"text":"Progress","color":"green","bold": true}
		bossbar set mapcraft_editor:progress color yellow
		bossbar set mapcraft_editor:progress players @e[tag=MC_Edit,type=minecraft:player]
		bossbar set mapcraft_editor:progress visible false
	# Team
		team add MC_White
		team modify MC_White color white
		team add MC_Green
		team modify MC_Green color green
		team add MC_DarkBlue
		team modify MC_DarkBlue color blue
		team add MC_Blue
		team modify MC_Blue color aqua
		team add MC_Yellow
		team modify MC_Yellow color gold
		team add MC_LigthYellow
		team modify MC_LigthYellow color yellow
		team add MC_Purple
		team modify MC_Purple color light_purple
		team add MC_Red
		team modify MC_Red color red
		team add MC_DarkRed
		team modify MC_DarkRed color dark_red
		team add MC_NoClip
		team modify MC_NoClip collisionRule never
# Gamerule
	gamerule command_block_output false
	gamerule max_command_sequence_length 1000000000
	gamerule send_command_feedback false
# Item -> block, only where the block id differs from the item id (get_block)
	data modify storage mapcraft_editor:data item_block set value {"minecraft:nether_star":"minecraft:end_portal","minecraft:ender_pearl":"minecraft:nether_portal","minecraft:water_bucket":"minecraft:water","minecraft:lava_bucket":"minecraft:lava","minecraft:wheat_seeds":"minecraft:short_grass","minecraft:snowball":"minecraft:powder_snow","minecraft:sweet_berries":"minecraft:sweet_berry_bush"}
# Overlay entities (editor pack mapcraft_editor_data): a reload bumps the generation so stale ones die
	scoreboard objectives add mapcraft.overlay dummy
	scoreboard objectives add mapcraft.ovid dummy
	scoreboard players add #generation mapcraft.overlay 1
	schedule function mapcraft_editor:overlay/tick 10t
# Tell the app (log bridge) the pack reloaded; as @a so each player gets the line with their own name
	execute as @a run tellraw @s [{"translate":"MC.command.editor","fallback":"/mapcraft editor %s","with":[{"selector":"@s"}]},{"text":" reloaded "},{"score":{"name":"#generation","objective":"mapcraft.overlay"}}]
# In-game edits reload once the app wrote them (sync/*); mapcraft_editor_data:sync sets #applied on load, one tick later we compare
	scoreboard objectives add mapcraft.sync dummy
	schedule function mapcraft_editor:sync/after 1t
