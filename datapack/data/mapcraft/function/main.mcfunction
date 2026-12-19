# MapCraft API (1.16 or upper)
# Created by Vex345, 2020 - ...
# Debug trace: proof that the tick runs (debug/check)
	execute if score #on MC_Trace matches 1 run scoreboard players add #beat MC_Trace 1
# Flows: a player who joins (first time, or after leaving: MC_Leave) runs flow/join, once per tick the timers run
	execute as @e[type=player] at @s unless score @s MC_PlayerID = @s MC_PlayerID run function mapcraft:built_in/flow/join
	execute as @e[type=player] at @s if score @s MC_Leave matches 1.. run function mapcraft:built_in/flow/join
# A dead player is not in @e: one with deaths not seen yet is alive again, at its respawn point
	execute as @e[type=player,scores={MC_Death=1..}] at @s run function mapcraft:built_in/flow/respawn
	function mapcraft:built_in/flow/call {fn:"tick"}
# Player position + rotation, generate unique ID if not exist
	execute as @e[type=player] at @s run function mapcraft:built_in/player/position
	execute as @e[type=player] at @s unless score @s MC_PlayerID = @s MC_PlayerID run function mapcraft:built_in/player/id_gen
# Zones (map data): enter / exit / inside per player, then the tracked entities once
	execute as @e[type=player] at @s run function mapcraft:built_in/zone/call {fn:"tick"}
	function mapcraft:built_in/zone/call {fn:"entities"}
# NPCs (map data): look/glow/click entity per NPC, presence every 10 ticks; then the conversations
	function mapcraft:built_in/npc/call {fn:"tick"}
	function mapcraft:npc/conv/main
# Player sound system: music and ambience channels, areas every 10 ticks (#t cycles 0..9)
	scoreboard players add #t MC_Sound 1
	execute if score #t MC_Sound matches 10.. run scoreboard players set #t MC_Sound 0
	execute as @e[type=player] at @s run function mapcraft:built_in/sound/tick
# Cutscenes: each camera plays its instance (function mapcraft:cutscene/play), then viewers no camera saw are released
	execute as @e[type=item_display,tag=mapcraft.cutscene.cam] at @s run function mapcraft:built_in/cutscene/tick
	execute as @a[tag=mapcraft.cutscene.viewer,tag=!mapcraft.cutscene.seen] at @s run function mapcraft:built_in/cutscene/orphan
	tag @a remove mapcraft.cutscene.seen
	execute as @e[tag=mapcraft.cutscene.actor,tag=!mapcraft.cutscene.actor.seen] run function mapcraft:built_in/cutscene/actor/remove
	tag @e[tag=mapcraft.cutscene.actor] remove mapcraft.cutscene.actor.seen
