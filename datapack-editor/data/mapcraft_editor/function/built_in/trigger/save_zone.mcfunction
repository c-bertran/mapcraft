function mapcraft_editor:sync/sent
tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" set-zone "},{"score":{"name":"@s","objective":"MC_TriggerEdit"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ2"}},{"text":" sync:"},{"score":{"name":"#sent","objective":"mapcraft.sync"}}]
scoreboard players reset @s MC_TriggerEdit
function mapcraft_editor:built_in/gui/tab/trigger/main
