# A player alive again after a death (main tick: MC_Death >= 1 on a living player): resets the count, then the map data runs flow/respawn as that player
scoreboard players reset @s MC_Death
function mapcraft:built_in/flow/call {fn:"respawn"}
