# Add a copy+paste job. In storage mapcraft-editor:copy new:
#	id (int, one job per id), slot (buffer area: x = slot*2048), dim ("minecraft:overworld"), x1 y1 z1 x2 y2 z2 (source box, sorted), ax ay az (anchor in the source),
#	px py pz (where the anchor goes), rot (quarter turns clockwise 0..3), cut (0|1: clear the source between copy and paste)
# The box is cut in 32x32x32 tiles, saved as structure templates mapcraft-editor:clip/p<id>/<i>_<j>_<k> through the buffer dimension
# (area of the player slot: x = slot*2048, clipboard at z 0, undo reserved at z 1024), then every tile is placed rotated around the paste position.
scoreboard players set #c32 MC_Calc 32
scoreboard players set #c2k MC_Calc 2048
data modify storage mapcraft-editor:copy new merge value {ph:"copy",wait:2,i:0,j:0,k:0,mr:"none",rs:"none"}
function mapcraft-editor:built_in/copy/size {lo:"x1",hi:"x2",w:"w",n:"ni"}
function mapcraft-editor:built_in/copy/size {lo:"y1",hi:"y2",w:"h",n:"nj"}
function mapcraft-editor:built_in/copy/size {lo:"z1",hi:"z2",w:"d",n:"nk"}
execute store result score #a MC_Calc run data get storage mapcraft-editor:copy new.id
scoreboard players add #a MC_Calc 1000000
execute store result storage mapcraft-editor:copy new.cid int 1 run scoreboard players get #a MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft-editor:copy new.slot
scoreboard players operation #a MC_Calc *= #c2k MC_Calc
execute store result storage mapcraft-editor:copy new.X0 int 1 run scoreboard players get #a MC_Calc
scoreboard players add #a MC_Calc 31
execute store result storage mapcraft-editor:copy new.X1 int 1 run scoreboard players get #a MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft-editor:copy new.rot
execute if score #a MC_Calc matches 1 run data modify storage mapcraft-editor:copy new.rs set value "clockwise_90"
execute if score #a MC_Calc matches 2 run data modify storage mapcraft-editor:copy new.rs set value "180"
execute if score #a MC_Calc matches 3 run data modify storage mapcraft-editor:copy new.rs set value "counterclockwise_90"
function mapcraft-editor:built_in/copy/enqueue_store with storage mapcraft-editor:copy new
