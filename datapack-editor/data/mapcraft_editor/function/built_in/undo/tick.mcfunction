# Every tick: one step for every queued backup / restore (storage mapcraft_editor:undo queue)
execute store result score #uc MC_Calc run data get storage mapcraft_editor:undo queue
execute if score #uc MC_Calc matches 1.. run function mapcraft_editor:built_in/undo/tick_next
