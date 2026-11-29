data merge entity @s {teleport_duration:3}
$execute if data storage mapcraft:cutscene frames.c$(id)[$(t)].c run data merge entity @s {teleport_duration:0}
$function mapcraft:built_in/cutscene/tp with storage mapcraft:cutscene frames.c$(id)[$(t)]
$execute if data storage mapcraft:cutscene frames.c$(id)[$(t)].e at @s run function mapcraft:built_in/cutscene/call {id:$(id),fn:"tick/$(t)"}

