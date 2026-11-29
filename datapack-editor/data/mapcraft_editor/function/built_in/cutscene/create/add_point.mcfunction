# Camera keys are eye positions: read them from a marker at the eyes (standing or sneaking)
execute anchored eyes positioned ^ ^ ^ run summon marker ~ ~ ~ {Tags:["mapcraft.editor","mapcraft.editor.eye"]}
function mapcraft_editor:sync/sent
tellraw @s [{"translate":"MC.command.cutscene","fallback":"/mapcraft cutscene %s","with":[{"selector":"@s"}]},{"text":" add-point "},{"nbt":"Pos[0]","entity":"@e[type=marker,tag=mapcraft.editor.eye,limit=1]","color":"#FF2C2C"},{"text":" "},{"nbt":"Pos[1]","entity":"@e[type=marker,tag=mapcraft.editor.eye,limit=1]","color":"#42FF2A"},{"text":" "},{"nbt":"Pos[2]","entity":"@e[type=marker,tag=mapcraft.editor.eye,limit=1]","color":"#036BFB"},{"text":" "},{"nbt":"Rotation[0]","entity":"@s","color":"#F0B222"},{"text":" "},{"nbt":"Rotation[1]","entity":"@s","color":"#F9E312"},{"text":" sync:"},{"score":{"name":"#sent","objective":"mapcraft.sync"}}]
kill @e[type=marker,tag=mapcraft.editor.eye]
function mapcraft_editor:built_in/gui/tab/cutscene/main
