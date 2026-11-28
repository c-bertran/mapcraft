# Kill click interactions whose owner is not online
scoreboard players operation #o mapcraft.state = @s MC_CursorTemp
scoreboard players set #found mapcraft.state 0
execute as @a if score @s MC_PlayerID = #o mapcraft.state run scoreboard players set #found mapcraft.state 1
execute if score #found mapcraft.state matches 0 run kill @s
