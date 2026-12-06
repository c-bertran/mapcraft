# Public: plays a map sound from the current position to every player in its range.
#	execute at <entity> run function mapcraft:sound/emit {sound:"sfx/door/open"}
$function mapcraft:built_in/sound/call {fn:"event/$(sound)/emit"}
