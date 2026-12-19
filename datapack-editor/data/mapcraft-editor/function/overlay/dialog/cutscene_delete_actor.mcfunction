# Args: c a n t (cutscene id, actor id, key number from 1, key tick). As the player: asks the app to delete that actor key (it refuses if the key moved)
$tellraw @s [{"translate":"MC.command.cutscene","fallback":"/mapcraft cutscene %s","with":[{"selector":"@s"}]},{"text":" delete-actor-point $(c) $(a) $(n) $(t)"}]
