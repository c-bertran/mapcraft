function mapcraft_editor:built_in/gui/menu/npc
tellraw @s [{"translate":"MC.gui.npc.place"},{"text":" "},{"translate":"MC.gui.npc.place.button","color":"#25CF90","click_event":{"action":"run_command","command":"trigger MC_Gui set 45"}},{"text":"\n"},{"translate":"MC.gui.npc.hint","color":"gray"}]
