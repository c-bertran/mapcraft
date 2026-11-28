# Kill leftover editor entities when the editor pack is gone (heartbeat stale or never set)
	schedule function mapcraft:built_in/editor_guard 40t replace
	execute store result score #now mapcraft.state run time query gametime
	execute unless score #editor_tick mapcraft.state matches -2147483648..2147483647 run kill @e[tag=mapcraft.editor]
	execute if score #editor_tick mapcraft.state matches -2147483648..2147483647 run scoreboard players operation #now mapcraft.state -= #editor_tick mapcraft.state
	execute if score #now mapcraft.state matches 41.. run kill @e[tag=mapcraft.editor]
