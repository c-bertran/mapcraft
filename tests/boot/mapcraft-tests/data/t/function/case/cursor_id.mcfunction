# Replaced pattern (player id -> helper entity MC_CursorTemp), on a marker standing in for the player. Two markers summoned apart can differ by float noise, hence ..0.001.
kill @e[tag=t_pl]
kill @e[tag=t_cur]
summon marker 1 70 1 {Tags:["t_pl"]}
summon marker 1 70 1 {Tags:["t_cur"]}
scoreboard players set @e[tag=t_pl] MC_PlayerID 4242
scoreboard players set @e[tag=t_cur] MC_CursorTemp 0
execute as @e[tag=t_pl] at @s run scoreboard players operation @e[tag=t_cur,distance=..0.001,limit=1] MC_CursorTemp = @s MC_PlayerID
execute if entity @e[tag=t_cur,scores={MC_CursorTemp=4242}] run say PASS:cursor_id
execute unless entity @e[tag=t_cur,scores={MC_CursorTemp=4242}] run say FAIL:cursor_id
kill @e[tag=t_pl]
kill @e[tag=t_cur]
