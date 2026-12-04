import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
rep("function zGererEcran() {","""// clic a une position donnee en fraction de l'ecran (boutons dessines par les mods maison, sans widget)
function zClic(sc, fx, fy, quoi) {
  var w = Client.getWindow().getGuiScaledWidth(), h = Client.getWindow().getGuiScaledHeight()
  var r1 = sc.mouseClicked(w * fx, h * fy, 0); var r2 = false; try { r2 = sc.mouseReleased(w * fx, h * fy, 0) } catch (e) {}
  zLog('clic « ' + quoi + ' » en ' + Math.round(w * fx) + ',' + Math.round(h * fy) + ' sur ' + w + 'x' + h + ' -> ' + r1 + '/' + r2)
}
function zGererEcran() {""")
rep("    if (age > 8 && age < 8.2) zAppuyer(sc, /r[ée]appara|respawn|revivre|recommencer|continuer|r[ée]veil/i)\n    if (age > 15) { try { Client.player.respawn() } catch (e) {} Client.setScreen(null) }",
"""    if (age > 8 && !ZC.mortCliquee) { ZC.mortCliquee = true; if (ZC.mortClic == 'revenir') zClic(sc, 0.39, 0.864, 'Revenir'); else zAppuyer(sc, /r[ée]appara|respawn|revivre|recommencer|continuer|r[ée]veil/i) }
    if (age > 12 && ZC.mortClic == 'revenir' && !ZC.mortEchec) { ZC.mortEchec = true; zLog('MORT : le clic sur Revenir n a pas ferme l ecran en 4 s, essai Entree'); try { sc.keyPressed(257, 0, 0) } catch (e) {} }
    if (age > 18) { zLog('MORT : ecran toujours ouvert apres 18 s, reapparition forcee'); try { Client.player.respawn() } catch (e) {} Client.setScreen(null) }""")
rep("if (ZC.peageChoix && /peage|Peage|Hud|atheria/.test(nom) && age > 3) { var re = ZC.peageChoix == 'payer' ? /payer/i : /refuser/i; ZC.peageChoix = null; zAppuyer(sc, re); return }",
"if (ZC.peageChoix && /fr\.atheria\.hud\.Menus/.test(nom)) { if (age > 3) { var pc = ZC.peageChoix; ZC.peageChoix = null; zShot('peage_ecran_' + pc); zClic(sc, pc == 'payer' ? 0.34 : 0.66, 0.77, pc) } return }")
rep("ZC.mortVue = false; ZC.mortClic = 'revenir';","ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir';")
io.open(p,'w',encoding='utf8').write(t)
