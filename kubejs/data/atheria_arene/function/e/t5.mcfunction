execute if score #etape atheria_arene matches 501 run execute in atheria_arene:arene run place template atheria_arene:ville_2_3 160 50 240
execute if score #etape atheria_arene matches 509 run execute in atheria_arene:arene run place template atheria_arene:ville_3_0 240 50 0
execute if score #etape atheria_arene matches 517 run execute in atheria_arene:arene run place template atheria_arene:ville_3_1 240 50 80
execute if score #etape atheria_arene matches 525 run execute in atheria_arene:arene run place template atheria_arene:ville_3_2 240 50 160
execute if score #etape atheria_arene matches 533 run execute in atheria_arene:arene run place template atheria_arene:ville_3_3 240 50 240
execute if score #etape atheria_arene matches 543 run execute in atheria_arene:arene run kill @e[type=minecraft:item]
execute if score #etape atheria_arene matches 544 run execute in atheria_arene:arene run forceload remove all
execute if score #etape atheria_arene matches 544 run say [Atheria] arene mini-ville posee (atheria_arene)
execute if score #etape atheria_arene matches 544 run scoreboard players set #propre atheria_arene 1
execute if score #etape atheria_arene matches 544 run scoreboard players set #etape atheria_arene -1
