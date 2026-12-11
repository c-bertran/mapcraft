advancement revoke @s only mapcraft-data:1
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"advancement 1 \"adv_boot\" ","color":"gray"},{"selector":"@s"}]
execute at @s run function #mapcraft-data:on/advancement/1/done
