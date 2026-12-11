# Debug trace in the chat of every player: zones (enter, exit) and flows (event, guards, each node, condition results).
# /function mapcraft:debug/on, then /function mapcraft:debug/off. Off, each traced line costs one score test.
scoreboard objectives add MC_Trace dummy
scoreboard players set #on MC_Trace 1
scoreboard players set #beat MC_Trace 0
tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"Trace on. Stop it with /function mapcraft:debug/off","color":"gray"}]
schedule function mapcraft:debug/check 10t replace
