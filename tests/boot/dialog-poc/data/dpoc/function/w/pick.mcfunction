$data modify storage dpoc:t go.n set from storage dpoc:d choices[$(i)].n
$data modify storage dpoc:h said set from storage dpoc:d choices[$(i)].t
# cinematic modes: show the player's reply on the double first
execute if score #mode dpoc_v matches 5..6 run return run function dpoc:cine/reply
function dpoc:goto with storage dpoc:t go
