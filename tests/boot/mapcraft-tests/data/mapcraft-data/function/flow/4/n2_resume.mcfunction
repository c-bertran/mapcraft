execute store result score #now MC_Flow run time query gametime
execute as @e[tag=mc.w.4.2] if score @s mc.w.4.2 <= #now MC_Flow at @s run function mapcraft-data:flow/4/n2_go
