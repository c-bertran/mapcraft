# Right click: cursor interaction (owner only) is just reset; an overlay label opens its dialog
advancement revoke @s only mapcraft_editor:click/right
scoreboard players operation #me mapcraft.state = @s MC_PlayerID
execute as @e[type=interaction,tag=mapcraft.click] if score @s MC_CursorTemp = #me mapcraft.state run data remove entity @s interaction
execute as @e[type=interaction,tag=mapcraft.ovclick,distance=..8] if data entity @s interaction run function mapcraft_editor:click/overlay_right
