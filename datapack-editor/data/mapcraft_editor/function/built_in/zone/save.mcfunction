function mapcraft_editor:sync/sent
tellraw @s [{"translate":"MC.command.zone","fallback":"/mapcraft zone %s","with":[{"selector":"@s"}]},{"text":" set-box "},{"score":{"name":"@s","objective":"MC_ZoneEdit"}},{"text":" 0 "},{"score":{"name":"@s","objective":"MC_CursorX1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ2"}},{"text":" sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
scoreboard players reset @s MC_ZoneEdit
function mapcraft_editor:built_in/gui/tab/zone/main
