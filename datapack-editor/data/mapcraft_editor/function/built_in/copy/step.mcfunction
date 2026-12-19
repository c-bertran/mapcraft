# One step of storage mapcraft-editor:copy head. Phases: copy (one tile per tick), cut (wait for the air fill of the source), paste (one tile per tick).
execute store result score #cw MC_Calc run data get storage mapcraft-editor:copy head.wait
execute if score #cw MC_Calc matches 1.. run return run function mapcraft-editor:built_in/copy/wait
execute if data storage mapcraft-editor:copy head{ph:"copy"} run return run function mapcraft-editor:built_in/copy/step_copy
execute if data storage mapcraft-editor:copy head{ph:"cut"} run return run function mapcraft-editor:built_in/copy/step_cut with storage mapcraft-editor:copy head
function mapcraft-editor:built_in/copy/step_paste
