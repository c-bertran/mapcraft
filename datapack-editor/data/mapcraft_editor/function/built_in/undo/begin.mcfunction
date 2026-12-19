# Run as the player. In storage mapcraft-editor:undo new: id, dim, x1..z2 (the region about to change), k ("job"|"copy"), p (the job to start once the backup is done).
# The region is cloned to the buffer dimension first (2 ticks for the chunks to load), then p goes to the fill / copy queue.
# Above the limit: no backup, a warning, p starts at once.
execute unless function mapcraft-editor:built_in/undo/prep run return run function mapcraft-editor:built_in/undo/skip
data modify storage mapcraft-editor:undo new.wait set value 2
data modify storage mapcraft-editor:undo queue append from storage mapcraft-editor:undo new
function mapcraft-editor:built_in/undo/load with storage mapcraft-editor:undo new
