# Run once by the request the app wrote (mapcraft-editor-data:request, scheduled on load). $(n) strictly increases, #request MC_Sync keeps the last one run.
$execute if score #request MC_Sync matches $(n).. run return 0
$scoreboard players set #request MC_Sync $(n)
$$(run)
