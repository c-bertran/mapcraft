# as an overlay label interaction that was left-clicked: tell the app to open its element, as the attacker
scoreboard players operation #ovid mapcraft.state = @s mapcraft.ovid
execute if entity @s[tag=mapcraft.ovk.trigger] on attacker run tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" open "},{"score":{"name":"#ovid","objective":"mapcraft.state"}}]
execute if entity @s[tag=mapcraft.ovk.cutscene] on attacker run tellraw @s [{"translate":"MC.command.cutscene","fallback":"/mapcraft cutscene %s","with":[{"selector":"@s"}]},{"text":" open "},{"score":{"name":"#ovid","objective":"mapcraft.state"}}]
data remove entity @s attack
