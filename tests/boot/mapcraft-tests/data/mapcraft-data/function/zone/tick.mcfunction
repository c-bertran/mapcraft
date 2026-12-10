execute if entity @s[tag=mc.z.1] run function mapcraft-data:zone/1/test
execute unless entity @s[tag=mc.z.1] positioned 203.5 71.5 201.5 if entity @s[distance=..7] run function mapcraft-data:zone/1/test
execute if entity @s[tag=mc.z.2] run function mapcraft-data:zone/2/test
execute unless entity @s[tag=mc.z.2] positioned 222.0 71.5 221.5 if entity @s[distance=..5] run function mapcraft-data:zone/2/test
