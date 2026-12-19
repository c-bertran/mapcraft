# Every tick: one tile for every queued copy job (storage mapcraft-editor:copy queue), no entity needed.
execute store result score #cj MC_Calc run data get storage mapcraft-editor:copy queue
execute if score #cj MC_Calc matches 1.. run function mapcraft-editor:built_in/copy/tick_next
