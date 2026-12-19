# Start the job kept in storage mapcraft-editor:undo pay (head.k says which queue)
execute if data storage mapcraft-editor:undo head{k:"job"} run data modify storage mapcraft-editor:job new set from storage mapcraft-editor:undo pay
execute if data storage mapcraft-editor:undo head{k:"job"} run function mapcraft-editor:built_in/fill/enqueue
execute if data storage mapcraft-editor:undo head{k:"copy"} run data modify storage mapcraft-editor:copy new set from storage mapcraft-editor:undo pay
execute if data storage mapcraft-editor:undo head{k:"copy"} run function mapcraft-editor:built_in/copy/enqueue
