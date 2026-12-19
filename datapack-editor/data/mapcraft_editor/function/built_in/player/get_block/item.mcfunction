# Block for item <id>: the id itself unless mapcraft-editor:data item_block has an entry. A non-block id fails the macro: nothing placed.
$data modify storage mapcraft-editor:tmp get_block.id set value "$(id)"
$data modify storage mapcraft-editor:tmp get_block.id set from storage mapcraft-editor:data item_block."$(id)"
function mapcraft-editor:built_in/player/get_block/place with storage mapcraft-editor:tmp get_block
