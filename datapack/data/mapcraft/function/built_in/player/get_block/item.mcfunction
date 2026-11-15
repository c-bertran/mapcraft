# Block for item <id>: the id itself unless mapcraft:data item_block has an entry. A non-block id fails the macro: nothing placed.
$data modify storage mapcraft:tmp get_block.id set value "$(id)"
$data modify storage mapcraft:tmp get_block.id set from storage mapcraft:data item_block."$(id)"
function mapcraft:built_in/player/get_block/place with storage mapcraft:tmp get_block
