# The current box is done and more remain: make the next one current (#cy = #y2 keeps the job queued)
data remove storage mapcraft_editor:job cur.boxes[0]
data modify storage mapcraft_editor:job cur merge from storage mapcraft_editor:job cur.boxes[0]
data modify storage mapcraft_editor:job cur.cx set from storage mapcraft_editor:job cur.x1
data modify storage mapcraft_editor:job cur.cy set from storage mapcraft_editor:job cur.y1
scoreboard players operation #cy MC_Calc = #y2 MC_Calc
