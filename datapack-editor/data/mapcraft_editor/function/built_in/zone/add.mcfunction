# Adding a box (MC_ZoneEdit = -id, see overlay/dialog/zone_add): send the new box of that zone
function mapcraft_editor:built_in/zone/add_id
function mapcraft_editor:sync/sent
tellraw @s [{"translate":"MC.command.zone","fallback":"/mapcraft zone %s","with":[{"selector":"@s"}]},{"text":" add-box "},{"score":{"name":"#zid","objective":"mapcraft.state"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ2"}},{"text":" sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
scoreboard players reset @s MC_ZoneEdit
function mapcraft_editor:built_in/gui/tab/zone/main
