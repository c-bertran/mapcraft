# Args: c n t (cutscene id, key number from 1, key tick). As the player: asks the app to delete that camera key (it refuses if the key moved)
function mapcraft_editor:sync/sent
$tellraw @s [{"translate":"MC.command.cutscene","fallback":"/mapcraft cutscene %s","with":[{"selector":"@s"}]},{"text":" delete-point $(c) $(n) $(t) sync:"},{"score":{"name":"#sent","objective":"MC_Sync"}}]
