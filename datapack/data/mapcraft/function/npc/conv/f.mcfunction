# After F the witness is in the main hand and the held item in the offhand: put both back, then confirm
item replace entity @s weapon.mainhand from entity @s weapon.offhand
function mapcraft:npc/conv/witness
scoreboard players set #go MC_Npc 1
