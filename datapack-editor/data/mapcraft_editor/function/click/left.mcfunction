# Left click on a click interaction: only the one owned by the clicker counts
advancement revoke @s only mapcraft_editor:click/left
scoreboard players operation #me mapcraft.state = @s MC_PlayerID
execute as @e[type=interaction,tag=mapcraft.click] if score @s MC_CursorTemp = #me mapcraft.state if data entity @s attack run function mapcraft_editor:click/left_own
execute as @e[type=interaction,tag=mapcraft.ovclick,distance=..8] if data entity @s attack run function mapcraft_editor:click/overlay
