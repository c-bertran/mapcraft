# Every 10 ticks: refresh who is editing, then kill overlay entities that are stale or have nobody to see them
schedule function mapcraft_editor:overlay/tick 10t
tag @a remove mapcraft.editing
tag @a[gamemode=creative,tag=!mapcraft.overlay.off] add mapcraft.editing
tag @a[gamemode=spectator,tag=!mapcraft.overlay.off] add mapcraft.editing
execute as @e[tag=mapcraft.overlay] unless score @s mapcraft.overlay = #generation mapcraft.overlay run kill @s
execute as @e[tag=mapcraft.overlay] at @s unless entity @a[tag=mapcraft.editing,distance=..32] run kill @s
