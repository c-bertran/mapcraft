# as the owned interaction: act as the attacker if it is the owner, then clear the attack record
execute on attacker if score @s MC_PlayerID = #me mapcraft.state if entity @s[tag=MC_Edit,tag=!Cutscene] run scoreboard players add @s MC_CursorClick 1
data remove entity @s attack
