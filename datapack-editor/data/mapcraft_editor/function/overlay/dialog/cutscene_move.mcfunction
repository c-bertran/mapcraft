# Args: c n t (as cutscene_delete). As the player: asks the app to move that camera key to the player's eyes and rotation (same capture as add_point)
execute anchored eyes positioned ^ ^ ^ run summon marker ~ ~ ~ {Tags:["mapcraft.editor","mapcraft.editor.eye"]}
function mapcraft_editor:sync/sent
$tellraw @s [{"translate":"MC.command.cutscene","fallback":"/mapcraft cutscene %s","with":[{"selector":"@s"}]},{"text":" move-point $(c) $(n) $(t) "},{"nbt":"Pos[0]","entity":"@e[type=marker,tag=mapcraft.editor.eye,limit=1]"},{"text":" "},{"nbt":"Pos[1]","entity":"@e[type=marker,tag=mapcraft.editor.eye,limit=1]"},{"text":" "},{"nbt":"Pos[2]","entity":"@e[type=marker,tag=mapcraft.editor.eye,limit=1]"},{"text":" "},{"nbt":"Rotation[0]","entity":"@s"},{"text":" "},{"nbt":"Rotation[1]","entity":"@s"},{"text":" sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
kill @e[type=marker,tag=mapcraft.editor.eye]
