import re
base = 'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/'
p = base + 'instances/Atheria-test-PR49/minecraft/kubejs/client_scripts/zz_pr49.js'
s = open(p, encoding='utf8').read()
s = s.replace("var P49 = { i: -1,", "var P49 = { jour: -1, i: -1,", 1)
# heure figee (le cycle du pack avance l'heure)
s = s.replace("  var e = ETAPES[P49.i]\n", "  if (P49.jour >= 0 && P49.t % 10 == 0) { var sv = pSrv(), jj = P49.jour; sv.execute(() => { sv.overworld().setDayTime(jj) }) }\n  var e = ETAPES[P49.i]\n", 1)
s = s.replace("'time set 6000',", "'time set 6000',", 1)
s = s.replace("pStep('init', 60, () => {", "pStep('init', 60, () => { P49.jour = 6000;", 1)
s = s.replace("pStep('nuit', 100, () => {", "pStep('nuit', 100, () => { P49.jour = 18000;", 1)
s = s.replace("pStep('th-nuit', 60, () => {", "pStep('th-nuit', 60, () => { P49.jour = 18000;", 1)
s = s.replace("pStep('plaque', 40, () => {", "pStep('plaque', 60, () => { P49.jour = 6000; pTp(P49.ox, P49.oz, 180, 5);", 1)
# vue 3e personne par la vraie touche F5 (Shoulder Surfing)
s = s.replace("pStep('armure', 80, () => { pCmd('time set 4000'); pTp(P49.ox, P49.oz, 30, 5); pCam(3); Client.options.hideGui = true }, { shot: '06_armure_face' }),",
 "pStep('armure0', 30, () => { pCam(1); pTp(P49.ox, P49.oz, 30, 5); Client.options.hideGui = true; console.info('[PR49] TOUCHE f5') }, { shot: '06a_vue_f5_1' }),\n  pStep('armure', 60, () => { console.info('[PR49] TOUCHE f5') }, { shot: '06_armure_face' }),")
s = s.replace("pStep('armure2', 60, () => pCam(2), { shot: '07_armure_dos' }),", "pStep('armure2', 60, () => { console.info('[PR49] TOUCHE f5'); console.info('[PR49] TOUCHE f5') }, { shot: '07_armure_dos' }), pStep('armure3', 20, () => { console.info('[PR49] TOUCHE f5'); console.info('[PR49] TOUCHE f5') }),")
s = s.replace("+ '_ops')); pCam(3) }, { shot: '07b_iz_ops' }),", "+ '_ops')) }, { shot: '07b_iz_ops' }),")
s = s.replace("pStep('iz-dos', 60, () => pCam(2), { shot: '07f_iz_snow_dos' }),", "pStep('iz-dos', 60, () => { console.info('[PR49] TOUCHE f5'); console.info('[PR49] TOUCHE f5') }, { shot: '07f_iz_snow_dos' }), pStep('iz-fin', 20, () => { console.info('[PR49] TOUCHE f5'); Client.options.hideGui = false }),")
s = s.replace("pStep('home3', 60, () => { pCam(3); Client.options.hideGui = true }, { shot: '03c_lunettes_home_3e' }), pStep('home4', 60, () => { pCam(1); Client.options.hideGui = false;",
 "pStep('home3', 60, () => { Client.options.hideGui = true; console.info('[PR49] TOUCHE f5'); console.info('[PR49] TOUCHE f5') }, { shot: '03c_lunettes_home_3e' }), pStep('home4', 60, () => { console.info('[PR49] TOUCHE f5'); Client.options.hideGui = false;")
# passe courte : on retire ce qui est deja mesure (N, zoom, OTAN, remplacements, FPS, feu, herbes, bateau)
s = s.replace("ClientEvents.tick(event => {", """var P49_SAUTE = /^(main-N|zoom|nato|ancien|fps-|feu|herbe|bateau|avance|w-|sans-shader|s-off|s-on|s-fin|film-marche|film-tourne)/
ETAPES = ETAPES.filter(e => !P49_SAUTE.test(e.n))
console.info('[PR49] etapes ' + ETAPES.map(e => e.n).join(','))
ClientEvents.tick(event => {""", 1)
assert s.count("TOUCHE f5") >= 9, s.count("TOUCHE f5")
open(p, 'w', encoding='utf8').write(s)

q = base + 'outils/test-pr49/pilote.ps1'
t = open(q, encoding='utf8').read()
t = t.replace("   elseif($x -match '^TOUCHE home')", "   elseif($x -match '^TOUCHE f5'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x74,[IntPtr](1 -bor (63 -shl 16))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x74,[IntPtr]([long]0xC0000001 -bor (63 -shl 16))); Start-Sleep -Milliseconds 300 }\n   elseif($x -match '^TOUCHE home')", 1)
t = t.replace("'pr49-test2'", "'pr49-test3'")
assert 'TOUCHE f5' in t and 'pr49-test3' in t
open(q, 'w', encoding='utf8').write(t)

o = base + 'instances/Atheria-test-PR49/minecraft/options.txt'
x = open(o, encoding='utf8', newline='').read()
for k, v in (('key_key.warborn.toggle_special_vision', 'key.keyboard.end'), ('key_key.warborn.toggle_helmet_top', 'key.keyboard.home'), ('key_key.warborn.open_backpack', 'key.keyboard.unknown'), ('key_key.cinematiczoom.zoom', 'key.mouse.5')):
    x, n = re.subn('^' + re.escape(k) + ':.*$', k + ':' + v, x, flags=re.M)
    assert n == 1, k
open(o, 'w', encoding='utf8', newline='').write(x)
print('ok')
