# Every tick: one slice for every queued job (storage mapcraft-editor:job queue), no entity needed.
scoreboard players set #jobs MC_Calc 0
execute store result score #jobs MC_Calc run data get storage mapcraft-editor:job queue
execute if score #jobs MC_Calc matches 1.. run function mapcraft-editor:built_in/fill/tick_next
