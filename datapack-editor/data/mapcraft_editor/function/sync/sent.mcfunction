# As the player, just before a bridge line that makes the app rewrite the packs: number it (the line ends with " sync:<n>"),
# then reload once the app has had time to write; the app writes the last number it saw into mapcraft_editor_data:sync (run on load).
scoreboard players add #sent mapcraft.sync 1
scoreboard players set #tries mapcraft.sync 0
schedule function mapcraft_editor:sync/reload 30t replace
