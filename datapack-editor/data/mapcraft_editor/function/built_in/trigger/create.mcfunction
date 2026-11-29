# Editing a trigger (overlay dialog, see overlay/dialog/trigger_edit): send its new zone; otherwise create a new trigger
execute if score @s MC_TriggerEdit matches 1.. run return run function mapcraft_editor:built_in/trigger/save_zone
function mapcraft_editor:sync/sent
tellraw @s [{"translate":"MC.command.trigger","fallback":"/mapcraft trigger %s","with":[{"selector":"@s"}]},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ1"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorX2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorY2"}},{"text":" "},{"score":{"name":"@s","objective":"MC_CursorZ2"}},{"text":" sync:"},{"score":{"name":"#sent","objective":"mapcraft.sync"}}]
function mapcraft_editor:built_in/gui/tab/trigger/main
