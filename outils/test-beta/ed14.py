import io
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="  { ph: 'conteneur' },"
assert t.count(a)==1
t=t.replace(a,r"""  { ph: 'survie' },
  // 7. survie au quotidien : soif, blessures et soins, air toxique et masque, arme a feu et bruit, dormir
  S('sv depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('clear @s'); zCmd('tp @s 2484 68 -2862 0 0') }, { w: 120 }),
  S('sv etat depart', () => zEtatSurvie('depart'), { w: 20 }),
  S('sv soif attente', () => { zFilm('30_soif_soins', 110); zCmd('effect give @s minecraft:hunger 20 60 true') }, { w: 400, fin: () => zEtatSurvie('apres 20 s de faim forcee (la soif doit avoir baisse)') }),
  S('sv boire prep', () => { zCmd('effect clear @s'); zCmd('give @s minecraft:potion[minecraft:potion_contents={potion:"minecraft:water"}] 2'); zCmd('give @s minecraft:bread 4') }, { w: 30, fin: () => zMain('potion') }),
  S('sv boire', () => zKey('keyUse', true), { w: 60, shot: '30_boire', fin: () => { zKey('keyUse', false); zEtatSurvie('apres avoir bu une bouteille d eau') } }),
  S('sv manger prep', () => zMain('bread'), { w: 10 }),
  S('sv manger', () => zKey('keyUse', true), { w: 50, fin: () => { zKey('keyUse', false); zEtatSurvie('apres avoir mange du pain') } }),
  S('sv chute', () => zCmd('tp @s ~ ~11 ~'), { w: 60, shot: '31_apres_chute', fin: () => zEtatSurvie('apres une chute de 11 blocs') }),
  S('sv bandage prep', () => zCmd('give @s firstaid:bandage 3'), { w: 20, fin: () => zMain('bandage') }),
  S('sv bandage', () => { ZC.soin = true; Client.gameMode.useItem(Client.player, ZH.MAIN_HAND) }, { w: 240, shot: '32_soin', fin: () => { ZC.soin = false; zEtatSurvie('8 s apres le bandage') } }),
  S('sv soif fin', () => zFilmFin(), { w: 10 }),
  // air toxique en zone rouge (Mamoudzou centre), sans puis avec masque
  S('sv air', () => { zCmd('tp @s 2920 80 -890 90 0'); zFilm('31_air_toxique', 60) }, { w: 120, shot: '33_air_entree' }),
  S('sv air sans masque', () => {}, { w: 280, shot: '34_air_sans_masque', fin: () => zEtatSurvie('zone rouge sans masque depuis 20 s') }),
  S('sv air masque', () => { zCmd('give @s atheria:masque_artisanal'); zCmd('give @s atheria:filtre 2') }, { w: 200, shot: '35_air_masque', fin: () => { zEtatSurvie('zone rouge avec masque artisanal et filtre depuis 10 s'); zFilmFin() } }),
  // arme a feu : dans la nature, tir sur un infecte, rechargement, bruit
  S('sv tir depart', () => { zCmd('effect clear @s'); zCmd('clear @s'); zCmd('spreadplayers 1750 -400 0 6 false @s'); zCmd('time set 6000') }, { w: 160 }),
  S('sv tir arme', () => { zCmd('effect give @s minecraft:resistance infinite 2 true'); zCmd('give @s tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:glock_17",GunCurrentAmmoCount:17}]'); zCmd('give @s tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}] 40') }, { w: 30, fin: () => { zMain('modern_kinetic_gun'); zCompterInfectes('avant les tirs') } }),
  S('sv tir cible', () => { zFilm('32_tir', 60); var p = Client.player, r = p.getYRot() * Math.PI / 180; zCmd('summon minecraft:zombie ' + (p.x - Math.sin(r) * 10).toFixed(1) + ' ' + (p.y + 1).toFixed(1) + ' ' + (p.z + Math.cos(r) * 10).toFixed(1) + ' {Tags:["zzbeta_tir"],PersistenceRequired:1b}') }, { w: 50 }),
  S('sv tir', () => { ZC.tirs = 0; ZC.tTir = Date.now(); ZC.tirErr = null }, { w: 60, max: 500, mesure: true, until: () => {
    var p = Client.player, cible = null, d = 40
    Client.level.entitiesForRendering().forEach(e => { var ty = '' + e.getType(); if (/zombie|inf_/.test(ty) && !/zombieawareness/.test(ty) && e.isAlive() && e.distanceTo(p) < d) { d = e.distanceTo(p); cible = e } })
    if (!cible) return Date.now() - ZC.tTir > 6000
    var dx = cible.x - p.x, dz = cible.z - p.z, dy = (cible.y + 1.3) - (p.y + 1.6)
    p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(-Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI)
    if (ZC.t % 8 == 0 && ZC.tirs < 14) { try { var Op = Java.loadClass('com.tacz.guns.api.client.gameplay.IClientPlayerGunOperator'); var op = Op.fromLocalPlayer(p); var r = op.shoot(); ZC.tirs++; if (ZC.tirs <= 2) zLog('tir ' + ZC.tirs + ' -> ' + r) } catch (x) { if (!ZC.tirErr) { ZC.tirErr = '' + x; zLog('ERREUR tir TACZ ' + x) } } }
    return Date.now() - ZC.tTir > 20000
  }, fin: () => { zLog('tirs demandes : ' + ZC.tirs + ' ; arme en main : ' + Client.player.getMainHandItem().getComponents()); zCompterInfectes('juste apres les tirs') } }),
  S('sv recharge', () => { try { var Op = Java.loadClass('com.tacz.guns.api.client.gameplay.IClientPlayerGunOperator'); Op.fromLocalPlayer(Client.player).reload(); zLog('rechargement demande') } catch (x) { zLog('ERREUR rechargement ' + x) } }, { w: 100, shot: '36_apres_tirs', fin: () => zLog('apres rechargement : ' + Client.player.getMainHandItem().getComponents()) }),
  S('sv bruit', () => {}, { w: 500, mesure: true, fin: () => { zCompterInfectes('30 s apres les tirs (attires par le bruit ?)'); zFilmFin(); zCmd('kill @e[tag=zzbeta_tir]') } }),
  // dormir : la nuit, un lit pose dehors puis dans la case du hameau
  S('sv nuit', () => { zCmd('effect clear @s'); zCmd('clear @s'); zCmd('tp @s 2408.5 66 -2759.5 0 0'); zCmd('time set 14000') }, { w: 160 }),
  S('sv lit', () => { zFilm('33_dormir', 40); zCmd('give @s minecraft:red_bed') }, { w: 20, fin: () => zMain('red_bed') }),
  S('sv lit pose', () => { var p = Client.player; p.setXRot(60); var H = Client.hitResult; zLog('vise ' + H.getType()); try { var r = Client.gameMode.useItemOn(p, ZH.MAIN_HAND, H); zLog('pose du lit -> ' + r) } catch (x) { zLog('ERREUR pose lit ' + x) } }, { w: 40, shot: '37_lit_pose' }),
  S('sv dormir', () => { var p = Client.player, H = Client.hitResult; try { var r = Client.gameMode.useItemOn(p, ZH.MAIN_HAND, H); zLog('clic sur le lit -> ' + r + ' (' + H.getType() + ')') } catch (x) { zLog('ERREUR dormir ' + x) } }, { w: 200, shot: '38_dormir', fin: () => { zSp(q => zLog('dormir : endormi=' + q.isSleeping() + ' heure=' + (q.level.getDayTime() % 24000))); zFilmFin() } }),
  S('sv reveil', () => {}, { w: 200, fin: () => zSp(q => zLog('apres 10 s : endormi=' + q.isSleeping() + ' heure=' + (q.level.getDayTime() % 24000))) }),
  { ph: 'conteneur' },""")
a="function zEtatConteneur(nom, positions) {"
assert t.count(a)==1
t=t.replace(a,r"""// met en main la premiere case de la barre qui contient cet objet
function zMain(motif) { var I = Client.player.getInventory(), ok = false; for (var s = 0; s < 9 && !ok; s++) if (('' + I.getItem(s).getItem()).indexOf(motif) >= 0) { I.selected = s; ok = true } zLog('en main (' + motif + ') : ' + (ok ? 'case ' + I.selected : 'ABSENT de la barre')) }
function zCompterInfectes(nom) { zSp(p => { var n = 0, pres = 0; p.level.getEntities().forEach(e => { var ty = '' + e.getType(); if (/spore:|hordes:|minecraft:zombie|minecraft:husk/.test(ty) && e.isAlive()) { var d = e.distanceTo(p); if (d < 64) n++; if (d < 24) pres++ } }); zLog('INFECTES ' + nom + ' : ' + n + ' a 64 blocs, ' + pres + ' a 24 blocs') }) }
// etat de survie lu cote serveur : vie, faim, effets, et les donnees des mods (soif, First Aid) telles qu'elles sont enregistrees
function zEtatSurvie(nom) {
  zSp(p => {
    var CT = Java.loadClass('net.minecraft.nbt.CompoundTag'), n = p.saveWithoutId(new CT()), morceaux = []
    ;['neoforge:attachments', 'NeoForgeData', 'ForgeCaps', 'ForgeData'].forEach(k => { if (n.contains(k)) { var c = n.getCompound(k); c.getAllKeys().forEach(kk => { if (/thirst|soif|firstaid|first_aid|damage|health|temperature/i.test('' + kk)) morceaux.push(kk + '=' + ('' + c.get(kk)).substring(0, 420)) }) } })
    var eff = []; p.getActiveEffects().forEach(e => eff.push(('' + e.getEffect().getRegisteredName()).replace('minecraft:', '') + ' ' + (e.getAmplifier() + 1)))
    zLog('SURVIE ' + nom + ' : vie ' + p.health.toFixed(1) + '/' + p.maxHealth + ', faim ' + p.foodData.foodLevel + ', effets [' + eff.join(', ') + '], filtre ' + p.persistentData.getInt('atheria_filtre_reste') + ' s, expo air ' + p.persistentData.getInt('atheria_air_expo') + ' s ; ' + morceaux.join(' ; '))
  })
}
"""+a)
# ecran de soin First Aid : choisir une partie blessee
a="  if (nom.indexOf('KnockdownNoticeScreen') >= 0) {"
assert t.count(a)==1
t=t.replace(a,"""  if (/firstaid/i.test(nom) && nom.indexOf('KnockdownNoticeScreen') < 0) {
    if (!ZC.ecrans[nom]) { ZC.ecrans[nom] = 1; zShot('ecran_first_aid') }
    if (age > 2 && !ZC.soinClic) { ZC.soinClic = true; var bs = zBoutons(sc); zLog('ecran First Aid : boutons [' + bs.map(b => '' + b.getMessage().getString() + (b.active ? '' : ' (inactif)')).join(' | ') + ']'); var ch = null; bs.forEach(b => { if (!ch && b.active && /pied|jambe|foot|leg/i.test('' + b.getMessage().getString())) ch = b }); if (ch) { zLog('soin sur : ' + ch.getMessage().getString()); ch.onPress() } }
    if (age > 9) { ZC.soinClic = false; Client.setScreen(null) }
    return
  }
"""+a)
io.open(p,'w',encoding='utf8').write(t)
