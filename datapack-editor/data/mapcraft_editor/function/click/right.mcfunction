# Right click: no cursor action yet, only reset the record (owner only)
advancement revoke @s only mapcraft_editor:click/right
scoreboard players operation #me mapcraft.state = @s MC_PlayerID
execute as @e[type=interaction,tag=mapcraft.click] if score @s MC_CursorTemp = #me mapcraft.state run data remove entity @s interaction
