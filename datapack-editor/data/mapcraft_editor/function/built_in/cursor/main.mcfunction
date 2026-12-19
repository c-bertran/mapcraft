# If stick = 1 and Cursor = 0
	execute unless entity @s[tag=MC_Edit] if items entity @s weapon.mainhand *[custom_data~{mapcraft:{tool:"cursor"}}] run function mapcraft-editor:built_in/cursor/create_cursor
# If stick = 1 and Cursor = 1
	execute if entity @s[tag=MC_Edit] if items entity @s weapon.mainhand *[custom_data~{mapcraft:{tool:"cursor"}}] run function mapcraft-editor:built_in/cursor/is_selected_cursor
# If stick = 0 and Cursor = 1
	execute if entity @s[tag=MC_Edit] unless items entity @s weapon.mainhand *[custom_data~{mapcraft:{tool:"cursor"}}] run function mapcraft-editor:built_in/cursor/not_selected_cursor
