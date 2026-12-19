# H lock (anchor, F witness), minus the zoom: the framing is the camera's job; no gravity while floating at the camera
function dpoc:h/start
attribute @s minecraft:movement_speed modifier remove dpoc:freeze
attribute @s minecraft:gravity modifier add dpoc:freeze -1 add_multiplied_total
effect give @s minecraft:invisibility infinite 0 true
