# @s: actor to remove. A mob plays its death animation where it dies: send it under the world first, out of sight.
# Untagged so the dying body (it stays about a second) is no longer counted as an actor.
tag @s remove mapcraft.cutscene.actor
execute at @s run tp @s ~ -1000 ~
# The parts of a rig ride the root: they go with it
execute on passengers run kill @s
kill @s
