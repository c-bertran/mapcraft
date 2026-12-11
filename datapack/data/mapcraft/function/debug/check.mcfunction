# 10 ticks after debug/on: mapcraft:main counts its ticks in #beat while the trace is on. None: the minecraft:tick tag did not load
execute if score #beat MC_Trace matches 1.. run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"Tick OK: zones and flows are tested every tick.","color":"gray"}]
execute unless score #beat MC_Trace matches 1.. run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"mapcraft:main does not run: the minecraft:tick tag failed to load (look for \"Couldn't load tag minecraft:tick\" in the game log), then /reload.","color":"red"}]
# The map data lists its zones and flows (missing when the map was never saved by this version of the app: only that line fails)
function mapcraft:built_in/zone/call {fn:"debug"}
function mapcraft:built_in/flow/call {fn:"debug"}
