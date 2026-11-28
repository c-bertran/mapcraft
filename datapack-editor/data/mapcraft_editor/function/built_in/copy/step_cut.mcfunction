# Macro (head): wait until the air fill of the source is done, then paste
$execute if data storage mapcraft_editor:job jobs."$(cid)" run return run data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy head
data modify storage mapcraft_editor:copy head.ph set value "paste"
data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy head
