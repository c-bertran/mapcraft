# @s: entity with MC_PlayerX/Y/Z (absolute blocks) and MC_PlayerRx (yaw) / MC_PlayerRy (pitch) in degrees.
execute store result storage mapcraft:tmp tp.x int 1 run scoreboard players get @s MC_PlayerX
execute store result storage mapcraft:tmp tp.y int 1 run scoreboard players get @s MC_PlayerY
execute store result storage mapcraft:tmp tp.z int 1 run scoreboard players get @s MC_PlayerZ
execute store result storage mapcraft:tmp tp.rx int 1 run scoreboard players get @s MC_PlayerRx
execute store result storage mapcraft:tmp tp.ry int 1 run scoreboard players get @s MC_PlayerRy
function mapcraft:built_in/instant_tp/tp with storage mapcraft:tmp tp
