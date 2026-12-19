# Left click on a click interaction: only the one owned by the clicker counts
advancement revoke @s only mapcraft-editor:click/left
scoreboard players operation #me mapcraft.state = @s MC_PlayerID
scoreboard players set #own mapcraft.state 0
execute as @e[type=interaction,tag=mapcraft.click] if score @s MC_CursorTemp = #me mapcraft.state if data entity @s attack run scoreboard players set #own mapcraft.state 1
execute if score #own mapcraft.state matches 1 run function mapcraft-editor:click/own_hit
# A label on the line of sight takes the click instead of the cursor
execute if score #own mapcraft.state matches 1 if entity @e[type=interaction,tag=mapcraft.ovhit] run function mapcraft-editor:click/overlay_open
execute if score #own mapcraft.state matches 1 if entity @e[type=interaction,tag=mapcraft.ovhit] as @e[type=interaction,tag=mapcraft.click] if score @s MC_CursorTemp = #me mapcraft.state run data remove entity @s attack
tag @e[type=interaction,tag=mapcraft.ovhit] remove mapcraft.ovhit
execute as @e[type=interaction,tag=mapcraft.click] if score @s MC_CursorTemp = #me mapcraft.state if data entity @s attack run function mapcraft-editor:click/left_own
execute as @e[type=interaction,tag=mapcraft.ovclick,distance=..8] if data entity @s attack run function mapcraft-editor:click/overlay
