# Editor heartbeat (shared with the runtime guard)
execute store result score #editor_tick mapcraft.state run time query gametime
# Mapcraft editor tick (runtime sets MC_PlayerID in mapcraft:main)
# GUI clicks go through the MC_Gui trigger: run_command needing op shows a confirm screen since 1.21.6
	execute as @a[scores={MC_Gui=1..}] at @s run function mapcraft-editor:built_in/gui/click
	scoreboard players enable @a MC_Gui
# Buffer area number of each editor
	execute as @a unless score @s MC_EditorSlot matches 1.. run function mapcraft-editor:built_in/player/slot
# Sliced fill jobs (queue in storage)
	function mapcraft-editor:built_in/fill/tick
	function mapcraft-editor:built_in/copy/tick
	function mapcraft-editor:built_in/undo/tick
# Player cursor system
	execute as @e[type=player,tag=!Cutscene,tag=MC_Edit] at @s run function mapcraft-editor:built_in/cursor/main
	execute as @e[type=player,tag=!Cutscene,tag=!MC_Edit] at @s if items entity @s weapon.mainhand *[custom_data~{mapcraft:{tool:"cursor"}}] run function mapcraft-editor:built_in/cursor/main
	execute as @e[type=player,tag=Cutscene,tag=MC_Edit] at @s run function mapcraft-editor:built_in/cursor/cutscene
	execute as @e[type=player,tag=Cutscene,tag=!MC_Edit] at @s if items entity @s weapon.mainhand *[custom_data~{mapcraft:{tool:"cursor"}}] run function mapcraft-editor:built_in/cursor/cutscene
	execute as @e[type=player,tag=MC_Edit,tag=Select,tag=!Draw] at @s run function mapcraft-editor:built_in/selection/main
	execute as @e[type=player,tag=MC_Edit,tag=!Select,tag=Draw] at @s run function mapcraft-editor:built_in/paintbrush/main
	execute as @e[type=player,tag=MC_Edit,tag=Select,tag=!Draw,tag=!Is_Moving_Cursor,tag=Fill] at @s if score @s MC_CursorClick matches ..3 run tag @s remove Fill
# Player fill / copy system
	execute as @e[type=player,tag=MC_Edit,tag=Select,tag=!Draw,tag=!Is_Moving_Cursor,tag=Fill] at @s if score @s MC_CursorClick matches 4.. run function mapcraft-editor:built_in/fill/main
	execute as @e[type=player,tag=MC_Edit,tag=Select,tag=!Draw,tag=!Is_Moving_Cursor,tag=Copy] at @s run function mapcraft-editor:built_in/copy/main
# Move entity checker
	execute as @e[tag=CheckIsMove] at @s run function mapcraft-editor:built_in/is_move/main
# Click interactions of players that left
	execute as @e[type=interaction,tag=mapcraft.click] run function mapcraft-editor:click/orphans
