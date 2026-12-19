# as the clicker: tell the app to open the element of the overlay label tagged mapcraft.ovhit
scoreboard players operation #ovid mapcraft.state = @e[type=interaction,tag=mapcraft.ovhit,limit=1] mapcraft.ovid
execute if entity @e[type=interaction,tag=mapcraft.ovhit,tag=mapcraft.ovk.zone] run tellraw @s [{"translate":"MC.command.zone","fallback":"/mapcraft zone %s","with":[{"selector":"@s"}]},{"text":" open "},{"score":{"name":"#ovid","objective":"mapcraft.state"}}]
# a cutscene point label carries cutscene*1000 + key number
execute if entity @e[type=interaction,tag=mapcraft.ovhit,tag=mapcraft.ovk.cutscenekey] run scoreboard players set #1000 mapcraft.state 1000
execute if score #ovid mapcraft.state matches 100000000.. run scoreboard players set #1000 mapcraft.state 10000
execute if score #1000 mapcraft.state matches 10000 if score #ovid mapcraft.state matches 100000000.. run scoreboard players remove #ovid mapcraft.state 100000000
execute if entity @e[type=interaction,tag=mapcraft.ovhit,tag=mapcraft.ovk.cutscenekey] run scoreboard players operation #ovid mapcraft.state /= #1000 mapcraft.state
execute if entity @e[type=interaction,tag=mapcraft.ovhit,tag=!mapcraft.ovk.zone] run tellraw @s [{"translate":"MC.command.cutscene","fallback":"/mapcraft cutscene %s","with":[{"selector":"@s"}]},{"text":" open "},{"score":{"name":"#ovid","objective":"mapcraft.state"}}]
