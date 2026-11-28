# Block for item <id>: the id itself unless mapcraft_editor:data item_block has an entry. A non-block id fails the macro: nothing placed.
$data modify storage mapcraft_editor:tmp get_block.id set value "$(id)"
$data modify storage mapcraft_editor:tmp get_block.id set from storage mapcraft_editor:data item_block."$(id)"
function mapcraft_editor:built_in/player/get_block/place with storage mapcraft_editor:tmp get_block
