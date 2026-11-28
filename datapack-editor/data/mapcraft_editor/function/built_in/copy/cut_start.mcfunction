# Macro (head): queue the sliced air fill of the source (job id = cid, so it never meets a fill of the player)
$data modify storage mapcraft_editor:job new set value {id:$(cid),block:"minecraft:air",x1:$(x1),y1:$(y1),z1:$(z1),x2:$(x2),y2:$(y2),z2:$(z2)}
function mapcraft_editor:built_in/fill/enqueue
data modify storage mapcraft_editor:copy head.ph set value "cut"
