$execute if data storage mapcraft-editor:job jobs."$(id)" run return 0
$data modify storage mapcraft-editor:job jobs."$(id)" set from storage mapcraft-editor:job new
data modify storage mapcraft-editor:job queue append value {}
data modify storage mapcraft-editor:job queue[-1].id set from storage mapcraft-editor:job new.id
