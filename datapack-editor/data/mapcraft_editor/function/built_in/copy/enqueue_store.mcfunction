$execute if data storage mapcraft_editor:copy queue[{id:$(id)}] run return 0
data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy new
$execute in mapcraft_editor:buffer run forceload add $(X0) 0 $(X1) 31
