$execute if data storage mapcraft_editor:job jobs."$(id)" run return 0
$data modify storage mapcraft_editor:job jobs."$(id)" set from storage mapcraft_editor:job new
data modify storage mapcraft_editor:job queue append value {}
data modify storage mapcraft_editor:job queue[-1].id set from storage mapcraft_editor:job new.id
