# Cursor model and size: the brush shape in Draw mode (MC_BrushType 0 sphere / 1 cube / 2 diamond, MC_BrushWidth 3..11), one block otherwise.
# Run every tick: cursor/shape only runs when the key changes (MC_CursorShape = last key; replacing the item each tick would resend it).
scoreboard players set #shape MC_Calc 1
execute if entity @s[tag=Draw] if score @s MC_BrushWidth matches 3.. run scoreboard players operation #shape MC_Calc = @s MC_BrushWidth
execute if entity @s[tag=Draw] if score @s MC_BrushWidth matches 3.. if score @s MC_BrushType matches 1 run scoreboard players add #shape MC_Calc 100
execute if entity @s[tag=Draw] if score @s MC_BrushWidth matches 3.. if score @s MC_BrushType matches 2 run scoreboard players add #shape MC_Calc 200
execute unless score @s MC_CursorShape = #shape MC_Calc run function mapcraft_editor:built_in/cursor/shape
