# Every tick: one tile for every queued copy job (storage mapcraft_editor:copy queue), no entity needed.
execute store result score #cj MC_Calc run data get storage mapcraft_editor:copy queue
execute if score #cj MC_Calc matches 1.. run function mapcraft_editor:built_in/copy/tick_next
