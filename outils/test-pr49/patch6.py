p = 'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/instances/Atheria-test-PR49/minecraft/kubejs/client_scripts/zz_pr49.js'
s = open(p, encoding='utf8').read()
# vide plus large et plus haut : la montagne faisait de l'ombre sur la plateforme
a = "for (var yy = 99; yy <= 130; yy++) pCmd('fill ' + (x - 24) + ' ' + yy + ' ' + (z - 24) + ' ' + (x + 24) + ' ' + yy + ' ' + (z + 67) + ' air')"
b = "for (var yy = 99; yy <= 200; yy++) pCmd('fill ' + (x - 45) + ' ' + yy + ' ' + (z - 45) + ' ' + (x + 45) + ' ' + yy + ' ' + (z + 70) + ' air')"
assert a in s
s = s.replace(a, b, 1)
s = s.replace("pStep('vide', 120,", "pStep('vide', 300,", 1)
# supports d'armure eclaires, de face puis de dos, independants de la vue F5
S = lambda m, x, z: "pCmd('summon armor_stand ' + (P49.ox + %d) + ' 100 ' + (P49.oz + %d) + ' {Rotation:[0f,0f],ShowArms:1b,NoGravity:1b,ArmorItems:[{id:\"fracturepoint:iz_boots_%s\",count:1},{id:\"fracturepoint:iz_leggings_%s\",count:1},{id:\"fracturepoint:iz_chestplate_%s\",count:1},{id:\"fracturepoint:iz_helmet_%s\",count:1}]}')" % (x, z, m, m, m, m)
supports = "; ".join(S(m, -6 + 3 * i, 6) for i, m in enumerate(['forest', 'ops', 'urban', 'desert', 'snow']))
etapes = ("pStep('supports', 60, () => { P49.jour = 6000; pCmd('kill @e[type=armor_stand]'); " + supports + " }),\n"
          "  pStep('supports-face', 80, () => { Client.options.hideGui = true; pTp(P49.ox, P49.oz + 12, 180, 15) }, { shot: '08_supports_face' }),\n"
          "  pStep('supports-pres', 60, () => pTp(P49.ox - 2, P49.oz + 9, 160, 20), { shot: '08b_supports_pres' }),\n"
          "  pStep('supports-dos', 80, () => pTp(P49.ox, P49.oz, 0, 15), { shot: '09_supports_dos' }),\n"
          "  pStep('supports-fin', 20, () => { Client.options.hideGui = false }),\n"
          "  pStep('fin',")
s = s.replace("pStep('fin',", etapes, 1)
# passe 7 : seulement plaque, armure et tenues (le reste est deja valide)
s = s.replace("var P49_SAUTE = /^(main-N|zoom|nato|ancien|fps-|feu|herbe|bateau|avance|w-|sans-shader|s-off|s-on|s-fin|film-marche|film-tourne)/",
              "var P49_SAUTE = /^(main-N|zoom|nato|ancien|fps-|feu|herbe|bateau|avance|w-|sans-shader|s-off|s-on|s-fin|film|charge|pose|repose|etat|nuit|touche|vision|home|off|equipe-thermal|th-)/", 1)
assert "supports-dos" in s and "|th-)/" in s
open(p, 'w', encoding='utf8').write(s)
print('ok')
