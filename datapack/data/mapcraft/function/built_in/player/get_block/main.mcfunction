# Block of the item in the player's inventory slot <slot>, placed at the current position. Run as the player.
$execute unless data entity @s Inventory[{Slot:$(slot)b}] run setblock ~ ~ ~ minecraft:air
$execute if data entity @s Inventory[{Slot:$(slot)b}] run function mapcraft:built_in/player/get_block/item with entity @s Inventory[{Slot:$(slot)b}]
