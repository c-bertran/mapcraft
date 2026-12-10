execute store result score @s mc.w.4.2 run time query gametime
scoreboard players add @s mc.w.4.2 10
tag @s add mc.w.4.2
schedule function mapcraft-data:flow/4/n2_resume 10t append
