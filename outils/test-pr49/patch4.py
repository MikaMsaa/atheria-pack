import re
p = 'instances/Atheria-test-PR49/minecraft/kubejs/client_scripts/zz_pr49.js'
s = open(p, encoding='utf8').read()
s = s.replace('var Y = 200', 'var Y = 100')
for a, b in ((" 198 ", " 98 "), (" 199 ", " 99 "), (" 197 ", " 97 "), (" 200 ", " 100 "), (" 205 ", " 105 "), (" 201 ", " 101 ")):
    s = s.replace("'" + a + "'", "'" + b + "'")
s = s.replace("+ ' 200 ' +", "+ ' 100 ' +")
s = s.replace("'minecraft:zombie ' + (x - 4) + ' 200 '", "'minecraft:zombie ' + (x - 4) + ' 100 '")
s = re.sub(r"(\+ \(x [+-] \d+\) \+ ' )200( ' \+)", r"\g<1>100\2", s)
s = s.replace('gamemode survival @s', 'gamemode creative @s')
s = s.replace('TOUCHE f4', 'TOUCHE end')
vide = "pStep('vide', 120, () => { var x = P49.ox, z = P49.oz; pCmd('tp @s ' + x + ' 140 ' + z + ' 0 0'); for (var yy = 99; yy <= 130; yy++) pCmd('fill ' + (x - 24) + ' ' + yy + ' ' + (z - 24) + ' ' + (x + 24) + ' ' + yy + ' ' + (z + 67) + ' air') }),\n  pStep('plateforme'"
s = s.replace("pStep('plateforme'", vide, 1)
s = s.replace("pStep('init', 60, () => {", "pStep('init', 60, () => { Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.warborn.toggle_special_vision') console.info('[PR49] vision sur ' + k.saveString()) });", 1)
s = s.replace("pStep('th-off', 40, () => console.info('[PR49] TOUCHE end')),",
 "pStep('th-film', 60, () => console.info('[PR49] FILM vision_thermique')), pStep('th-film2', 100, () => { pCmd('tp @s ~ ~ ~ 220 0') }), pStep('th-film3', 100, () => { pCmd('tp @s ~ ~ ~ 150 0') }), pStep('th-film4', 60, () => console.info('[PR49] FILMFIN')),\n  pStep('th-off', 40, () => console.info('[PR49] TOUCHE end')),")
s = s.replace("pStep('plaque2', 160,", "pStep('plaque1', 2, () => { var H = Java.loadClass('net.minecraft.world.InteractionHand'); Client.gameMode.useItem(Client.player, H.MAIN_HAND) }), pStep('plaque1b', 25, () => {}, { shot: '05a_plaque_pose' }),\n  pStep('plaque2', 160,")
open(p, 'w', encoding='utf8').write(s)
print(len(re.findall(r"' 2\d\d '", s)), 'restes 2xx;', s.count('TOUCHE end'), 'end;', s.count('survival'), 'survival')

q = 'outils/test-pr49/pilote.ps1'
t = open(q, encoding='utf8').read()
t = t.replace("'^TOUCHE f4'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x73,[IntPtr](1 -bor (62 -shl 16)))", "'^TOUCHE end'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x23,[IntPtr](1 -bor (79 -shl 16) -bor (1 -shl 24)))")
t = t.replace("[void][Wq]::PostMessage($h,0x101,[IntPtr]0x73,[IntPtr]([long]0xC0000001 -bor (62 -shl 16)))", "[void][Wq]::PostMessage($h,0x101,[IntPtr]0x23,[IntPtr]([long]0xC0000001 -bor (79 -shl 16) -bor (1 -shl 24)))")
t = t.replace("'pr49-test'", "'pr49-test2'")
assert "TOUCHE end" in t and "0x23" in t and 'pr49-test2' in t
open(q, 'w', encoding='utf8').write(t)
