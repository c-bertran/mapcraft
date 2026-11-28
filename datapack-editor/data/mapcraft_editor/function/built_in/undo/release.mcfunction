# Start the job kept in storage mapcraft_editor:undo pay (head.k says which queue)
execute if data storage mapcraft_editor:undo head{k:"job"} run data modify storage mapcraft_editor:job new set from storage mapcraft_editor:undo pay
execute if data storage mapcraft_editor:undo head{k:"job"} run function mapcraft_editor:built_in/fill/enqueue
execute if data storage mapcraft_editor:undo head{k:"copy"} run data modify storage mapcraft_editor:copy new set from storage mapcraft_editor:undo pay
execute if data storage mapcraft_editor:undo head{k:"copy"} run function mapcraft_editor:built_in/copy/enqueue
