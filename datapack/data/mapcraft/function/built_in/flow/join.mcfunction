# A player joins (first time, or came back): resets its leave counter, then the map data runs its flow/join as that player
scoreboard players reset @s MC_Leave
function mapcraft:built_in/flow/call {fn:"join"}
