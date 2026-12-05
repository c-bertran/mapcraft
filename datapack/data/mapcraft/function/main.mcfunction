# MapCraft API (1.16 or upper)
# Created by Vex345, 2020 - ...
# Player position + rotation, generate unique ID if not exist, instance Trigger
	execute as @e[type=player] at @s run function mapcraft:built_in/player/position
	execute as @e[type=player] at @s unless score @s MC_PlayerID = @s MC_PlayerID run function mapcraft:built_in/player/id_gen
	execute as @e[type=player] at @s unless score @s MC_Trigger = @s MC_Trigger run function mapcraft:built_in/trigger/player_gen
# Player trigger system
	execute as @e[type=player] at @s run function mapcraft:built_in/trigger/main
# Player music system
	execute as @e[type=player] at @s unless score @s MC_Music = @s MC_Music run scoreboard players set @s MC_Music 0
	execute as @e[type=player] at @s unless score @s MC_MusicTime = @s MC_MusicTime run scoreboard players set @s MC_MusicTime 0
	execute as @e[type=player] at @s run function mapcraft:built_in/music/main
# Cutscenes: each camera plays its instance (function mapcraft:cutscene/play), then viewers no camera saw are released
	execute as @e[type=item_display,tag=mapcraft.cutscene.cam] at @s run function mapcraft:built_in/cutscene/tick
	execute as @a[tag=mapcraft.cutscene.viewer,tag=!mapcraft.cutscene.seen] at @s run function mapcraft:built_in/cutscene/orphan
	tag @a remove mapcraft.cutscene.seen
	execute as @e[tag=mapcraft.cutscene.actor,tag=!mapcraft.cutscene.actor.seen] run function mapcraft:built_in/cutscene/actor/remove
	tag @e[tag=mapcraft.cutscene.actor] remove mapcraft.cutscene.actor.seen
