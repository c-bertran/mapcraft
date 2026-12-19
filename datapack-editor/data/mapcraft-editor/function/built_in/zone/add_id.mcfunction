# As the player: #zid = the zone being added a box (MC_ZoneEdit holds -id while adding)
scoreboard players set #m1 mapcraft.state -1
scoreboard players operation #zid mapcraft.state = @s MC_ZoneEdit
scoreboard players operation #zid mapcraft.state *= #m1 mapcraft.state
