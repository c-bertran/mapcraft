function mapcraft_editor:built_in/gui/menu/trigger
tellraw @s [{"text":"\n"},{"translate":"MC.gui.trigger.create"},{"text":" "},{"translate":"MC.gui.selection.Start","color":"#25CF90","click_event":{"action":"run_command","command":"trigger MC_Gui set 37"}}]
