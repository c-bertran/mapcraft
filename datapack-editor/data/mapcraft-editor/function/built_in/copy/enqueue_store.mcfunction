$execute if data storage mapcraft-editor:copy queue[{id:$(id)}] run return 0
data modify storage mapcraft-editor:copy queue append from storage mapcraft-editor:copy new
$execute in mapcraft-editor:buffer run forceload add $(X0) 0 $(X1) 31
