import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
# repartir en pleine forme : mort puis Revenir
rep("  S('sv etat depart', () => zEtatSurvie('depart'), { w: 20 }),",
"""  S('sv remise a neuf', () => { ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir'; zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('sv retour route', () => { zCmd('clear @s'); zCmd('tp @s 2484 68 -2862 0 0') }, { w: 100 }),
  S('sv etat depart', () => zEtatSurvie('depart'), { w: 20 }),""")
# bandage : choisir la partie puis maintenir Utiliser
rep("  S('sv bandage', () => { ZC.soin = true; Client.gameMode.useItem(Client.player, ZH.MAIN_HAND) }, { w: 240, shot: '32_soin', fin: () => { ZC.soin = false; zEtatSurvie('8 s apres le bandage') } }),",
"""  S('sv bandage', () => { ZC.soinClic = false; Client.gameMode.useItem(Client.player, ZH.MAIN_HAND) }, { w: 80, shot: '32_soin_choix' }),
  S('sv bandage maintien', () => zKey('keyUse', true), { w: 70, shot: '32_soin_en_cours', fin: () => zKey('keyUse', false) }),
  S('sv bandage effet', () => {}, { w: 200, fin: () => zEtatSurvie('10 s apres le bandage (maintenu 3,5 s)') }),""")
# lit : viser le sol un tick avant
rep("  S('sv lit pose', () => { var p = Client.player; p.setXRot(60); var H = Client.hitResult;",
"""  S('sv lit vise', () => { Client.player.setXRot(70); Client.player.setYRot(0) }, { w: 20 }),
  S('sv lit pose', () => { var p = Client.player; var H = Client.hitResult;""")
rep("  S('sv dormir', () => { var p = Client.player, H = Client.hitResult;","  S('sv dormir vise', () => { Client.player.setXRot(55) }, { w: 20 }),\n  S('sv dormir', () => { var p = Client.player, H = Client.hitResult;")
# tir : cible plus loin, infectes lointains pour le bruit
rep("zCmd('summon minecraft:zombie ' + (p.x - Math.sin(r) * 10).toFixed(1)","zCmd('execute at @s run summon spore:inf_human ~40 ~2 ~ {Tags:[\"zzbeta_tir\"],PersistenceRequired:1b}'); zCmd('execute at @s run summon spore:inf_human ~-45 ~2 ~10 {Tags:[\"zzbeta_tir\"],PersistenceRequired:1b}'); zCmd('summon minecraft:zombie ' + (p.x - Math.sin(r) * 10).toFixed(1)")
rep("  S('sv bruit', () => {}, { w: 500, mesure: true, fin: () => { zCompterInfectes('30 s apres les tirs (attires par le bruit ?)');",
"  S('sv bruit', () => {}, { w: 500, mesure: true, fin: () => { zSp(q => { var l = []; q.level.getEntities().forEach(e => { if (e.tags.contains('zzbeta_tir') && e.isAlive()) l.push(('' + e.getType()) + ' a ' + Math.round(e.distanceTo(q)) + ' blocs') }); zLog('BRUIT : les infectes poses a 40 et 46 blocs sont maintenant : ' + (l.join(' ; ') || 'tous morts')) }); zCompterInfectes('30 s apres les tirs (attires par le bruit ?)');")
io.open(p,'w',encoding='utf8').write(t)
