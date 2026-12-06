# MapCraft API (1.16 or upper)
# Created by Vex345, 2020 - ...
# Player position + rotation, generate unique ID if not exist, instance Trigger
	execute as @e[type=player] at @s run function mapcraft:built_in/player/position
	execute as @e[type=player] at @s unless score @s MC_PlayerID = @s MC_PlayerID run function mapcraft:built_in/player/id_gen
	execute as @e[type=player] at @s unless score @s MC_Trigger = @s MC_Trigger run function mapcraft:built_in/trigger/player_gen
# Player trigger system
	execute as @e[type=player] at @s run function mapcraft:built_in/trigger/main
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
