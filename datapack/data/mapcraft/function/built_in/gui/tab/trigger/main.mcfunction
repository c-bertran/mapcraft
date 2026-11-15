function mapcraft:built_in/gui/menu/trigger
tellraw @s [{"text":"\n"},{"translate":"MC.gui.trigger.create"},{"text":" "},{"translate":"MC.gui.selection.Start","color":"#25CF90","click_event":{"action":"run_command","command":"function mapcraft:built_in/trigger/create"}}]
