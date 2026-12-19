# Small per-player number for the player's area of the buffer dimension (x from slot*2048): MC_PlayerID is random and overflows id*2048.
# shortcut: slots are never reused, the area leaves the 30M world border after 14647 editors; renumber when that matters
scoreboard players add #next MC_EditorSlot 1
scoreboard players operation @s MC_EditorSlot = #next MC_EditorSlot
