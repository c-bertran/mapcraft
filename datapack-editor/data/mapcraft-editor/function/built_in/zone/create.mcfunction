# MC_ZoneEdit = id: editing box 1 of that zone (overlay/dialog/zone_edit) -> set-box; = -id: adding a box (overlay/dialog/zone_add) -> add-box; unset: create a zone
execute if score @s MC_ZoneEdit matches 1.. run return run function mapcraft-editor:built_in/zone/save
execute if score @s MC_ZoneEdit matches ..-1 run return run function mapcraft-editor:built_in/zone/add
tellraw @s [{"translate":"MC.command.zone","fallback":"/mapcraft zone %s","with":[{"selector":"@s"}]},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ2"}}]
function mapcraft-editor:built_in/gui/tab/zone/main
