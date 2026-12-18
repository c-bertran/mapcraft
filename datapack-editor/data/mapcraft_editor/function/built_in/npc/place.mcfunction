# NPC positions are feet positions: Pos is the feet, Rotation[0] the yaw. $(cmd) is place (move the selected NPC) or add (a new one)
$tellraw @s [{"translate":"MC.command.npc","fallback":"/mapcraft npc %s","with":[{"selector":"@s"}]},{"text":" $(cmd) "},{"nbt":"Pos[0]","entity":"@s","color":"#FF2C2C"},{"text":" "},{"nbt":"Pos[1]","entity":"@s","color":"#42FF2A"},{"text":" "},{"nbt":"Pos[2]","entity":"@s","color":"#036BFB"},{"text":" "},{"nbt":"Rotation[0]","entity":"@s","color":"#F0B222"}]
function mapcraft_editor:built_in/gui/tab/npc/main
