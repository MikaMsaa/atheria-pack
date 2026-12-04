// TEST BETA (copie Atheria-test-beta seulement, jamais dans le pack) : joueur-robot cote client.
// Joue comme un nouveau joueur : arrivee, intro, chien, Bakoutoubo, Rayek, quetes (avec les vrais dialogues),
// tous les PNJ de quete, situations (nuit, horde, combat, mort, peage, tempete, lune...), mesures (images, saccades, memoire).
// Le pilote (pilote.ps1) lit les lignes [BETA] du journal : FILM <nom> <s>, FILMFIN, FIN, coeur.
var ZC = { i: -1, t: 0, pret: 0, fini: false, ecrans: {}, ecran: '', ecranDepuis: 0, frames: [], fprec: 0, coeurT: 0,
  dlg: { actif: false, n: 0, nc: 0, choix: 1, vus: 0, tours: 0, debut: 0 }, res: null, budgetQ: 0, quetesDebut: 0, marche: null, bloque: 0, derniere: null,
  mort: 0, resume: [], parler: null, debutTest: Date.now(), nbDialogues: 0 }
var ZH = Java.loadClass('net.minecraft.world.InteractionHand')
function zSrv() { return Client.getSingleplayerServer() }
function zLog(t) { console.info('[BETA] ' + t) }
function zCmd(c) { var s = zSrv(); if (!s) return; s.execute(() => { try { var sp = s.getPlayerList().getPlayers().get(0); s.getCommands().performPrefixedCommand(sp.createCommandSourceStack().withPermission(4).withSuppressedOutput(), c) } catch (e) { zLog('ERREUR commande ' + c + ' : ' + e) } }) }
function zSp(f) { var s = zSrv(); if (!s) return; s.execute(() => { try { f(s.getPlayerList().getPlayers().get(0)) } catch (e) { zLog('ERREUR serveur ' + e) } }) }
function zShot(id) { zLog('IMAGE ' + ('' + id).replace(/[^A-Za-z0-9_-]/g, '')) }
function zCam(n) { var C = Java.loadClass('net.minecraft.client.CameraType'); Client.options.setCameraType(n == 3 ? C.THIRD_PERSON_FRONT : n == 2 ? C.THIRD_PERSON_BACK : C.FIRST_PERSON) }
function zKey(k, on) { try { Client.options[k].setDown(on) } catch (e) {} }
function zToutLacher() { ['keyUp', 'keyDown', 'keyLeft', 'keyRight', 'keyJump', 'keySprint', 'keyShift'].forEach(k => zKey(k, false)) }
function zMem() { try { var M = Java.loadClass('java.lang.management.ManagementFactory').getMemoryMXBean().getHeapMemoryUsage(); return Math.round(M.getUsed() / 1048576) + '/' + Math.round(M.getMax() / 1048576) + ' Mo' } catch (e) { return '?' } }
function zPos() { var p = Client.player; return p ? Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) : '?' }
function zRes() { return ZC.res }
function zLireRes() { ZC.res = null; zSp(p => { var s = '' + p.persistentData.getString('zzbeta_r'); try { ZC.res = JSON.parse(s) } catch (e) { ZC.res = { erreur: 'lecture ' + s } } }) }

// --- mesures d'images : temps entre deux images rendues
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', e => {
  var n = Date.now()
  if (ZC.fprec > 0 && ZC.frames.length < 30000) ZC.frames.push(n - ZC.fprec)
  if (ZC.fprec > 0 && n - ZC.fprec > 1500 && ZC.i >= 0) console.info('[BETA] GEL image de ' + (n - ZC.fprec) + ' ms pendant ' + (ETAPES[ZC.i] ? ETAPES[ZC.i].n : '?'))
  ZC.fprec = n
})
function zStats(nom) {
  var f = ZC.frames; ZC.frames = []
  if (f.length < 5) return
  var s = 0, max = 0, a50 = 0, a100 = 0, a250 = 0, a1000 = 0
  f.forEach(v => { s += v; if (v > max) max = v; if (v > 50) a50++; if (v > 100) a100++; if (v > 250) a250++; if (v > 1000) a1000++ })
  var tri = f.slice().sort((a, b) => b - a), p99 = tri[Math.max(0, Math.floor(f.length / 100) - 1)]
  var ligne = 'MESURE ' + nom + ' : ' + Math.round(f.length * 1000 / s) + ' i/s, 1% bas ' + Math.round(1000 / Math.max(1, p99)) + ' i/s, pire image ' + max + ' ms, >50ms ' + a50 + ', >100ms ' + a100 + ', >250ms ' + a250 + ', >1s ' + a1000 + ', ' + f.length + ' images, memoire ' + zMem()
  zLog(ligne); ZC.resume.push(ligne)
}

// --- ecrans
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Opening', e => {
  var nom = '' + e.getNewScreen()
  zLog('ecran ouvre ' + nom.replace(/@[0-9a-f]+$/, '') + ' (' + zPos() + ')')
})
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Closing', e => {
  var nom = ('' + e.getScreen()).replace(/@[0-9a-f]+$/, '')
  zLog('ecran ferme ' + nom + ' apres ' + ((Date.now() - ZC.ecranDepuis) / 1000).toFixed(1) + ' s')
})
function zBoutons(sc) { var l = []; try { sc.children().forEach(w => { if (w.onPress && w.getMessage) l.push(w) }) } catch (e) {} return l }
function zAppuyer(sc, re) {
  var bs = zBoutons(sc), choisi = null
  bs.forEach(b => { if (!choisi && re.test('' + b.getMessage().getString())) choisi = b })
  if (!choisi && bs.length) choisi = bs[0]
  zLog('boutons [' + bs.map(b => '' + b.getMessage().getString()).join(' | ') + '] -> ' + (choisi ? choisi.getMessage().getString() : 'aucun'))
  if (choisi) { choisi.onPress(); return true }
  return false
}
// clic a une position donnee en fraction de l'ecran (boutons dessines par les mods maison, sans widget)
function zClic(sc, fx, fy, quoi) {
  var w = Client.getWindow().getGuiScaledWidth(), h = Client.getWindow().getGuiScaledHeight()
  var r1 = sc.mouseClicked(w * fx, h * fy, 0); var r2 = false; try { r2 = sc.mouseReleased(w * fx, h * fy, 0) } catch (e) {}
  zLog('clic « ' + quoi + ' » en ' + Math.round(w * fx) + ',' + Math.round(h * fy) + ' sur ' + w + 'x' + h + ' -> ' + r1 + '/' + r2)
}
function zGererEcran() {
  var sc = Client.screen
  var nom = sc == null ? '' : ('' + sc).replace(/@[0-9a-f]+$/, '')
  if (nom != ZC.ecran) { ZC.ecran = nom; ZC.ecranDepuis = Date.now(); ZC.dlg.tours = 0; ZC.mortCliquee = false; ZC.mortEchec = false; if (!ZC.mortClic) ZC.mortClic = 'revenir' }
  if (sc == null) { if (ZC.dlg.actif) { ZC.dlg.actif = false; zLog('dialogue ferme (' + ZC.dlg.n + ' appuis)') } return }
  var age = (Date.now() - ZC.ecranDepuis) / 1000
  if (nom.indexOf('EcranDialogue') >= 0) {
    if (!ZC.dlg.actif) { ZC.dlg.actif = true; ZC.dlg.n = 0; ZC.dlg.nc = 0; ZC.dlg.debut = Date.now(); ZC.nbDialogues++; zShot('dlg_' + (ZC.dlgNom || 'pnj') + '_ouvert') }
    ZC.dlg.tours++
    if (ZC.dlg.tours % 50 == 0) {
      ZC.dlg.n++
      // a chaque pas : si des choix sont affiches, la touche est acceptee (keyPressed renvoie vrai) ; sinon Espace (ligne suivante)
      var ordre = [ZC.dlg.choix, 2, 3, 4, 5, 9], voulu = ordre[Math.min(ZC.dlg.nc, ordre.length - 1)], pris = 0
      if (sc.keyPressed(48 + voulu, 0, 0)) pris = voulu
      else for (var kk = 5; kk >= 1 && !pris; kk--) if (sc.keyPressed(48 + kk, 0, 0)) pris = kk
      if (pris) { ZC.dlg.nc++; zLog('dialogue : choix ' + pris + ' (' + ZC.dlg.nc + 'e choix)') } else sc.keyPressed(32, 0, 0)
      if (ZC.dlg.n < 14) zShot('dlg_' + (ZC.dlgNom || 'pnj') + '_' + ZC.dlg.n)
      if (ZC.dlg.nc >= 7) { zLog('dialogue : 7 choix faits, Echap'); sc.keyPressed(256, 0, 0) }
    }
    if (age > 150) { zLog('DIALOGUE TROP LONG (150 s), Echap'); sc.keyPressed(256, 0, 0) }
    return
  }
  if (nom.indexOf('EcranCinematique') >= 0) { ZC.vuIntro = true; if (age > 120) { zLog('CINEMATIQUE BLOQUEE (120 s), fermeture'); Client.setScreen(null) } return }
  if (/video|watermedia|conditional/i.test(nom)) { ZC.vuIntro = true; if (age > 200) { zLog('VIDEO BLOQUEE (200 s), fermeture'); Client.setScreen(null) } return }
  if (/LevelLoading|ReceivingLevel|ProgressScreen|ConnectScreen|GenericMessage|GenericDirtMessage/.test(nom)) { if (age > 180) zLog('CHARGEMENT LONG ' + nom + ' ' + Math.round(age) + ' s'); return }
  if (nom.indexOf('fr.atheria.hud.Mort') >= 0 || nom.indexOf('DeathScreen') >= 0) {
    if (age > 4 && !ZC.mortVue) { ZC.mortVue = true; zShot('mort_ecran') }
    if (age > 8 && !ZC.mortCliquee) { ZC.mortCliquee = true; if (ZC.mortClic == 'revenir') zClic(sc, 0.39, 0.864, 'Revenir'); else zAppuyer(sc, /r[ée]appara|respawn|revivre|recommencer|continuer|r[ée]veil/i) }
    if (age > 12 && ZC.mortClic == 'revenir' && !ZC.mortEchec) { ZC.mortEchec = true; zLog('MORT : le clic sur Revenir n a pas ferme l ecran en 4 s, essai Entree'); try { sc.keyPressed(257, 0, 0) } catch (e) {} }
    if (age > 18) { zLog('MORT : ecran toujours ouvert apres 18 s, reapparition forcee'); try { Client.player.respawn() } catch (e) {} Client.setScreen(null) }
    return
  }
  if (/firstaid/i.test(nom) && nom.indexOf('KnockdownNoticeScreen') < 0) {
    if (!ZC.ecrans[nom]) { ZC.ecrans[nom] = 1; zShot('ecran_first_aid') }
    if (age > 2 && !ZC.soinClic) { ZC.soinClic = true; var bs = zBoutons(sc); zLog('ecran First Aid : boutons [' + bs.map(b => '' + b.getMessage().getString() + (b.active ? '' : ' (inactif)')).join(' | ') + ']'); var ch = null; bs.forEach(b => { if (!ch && b.active && /pied|jambe|foot|leg/i.test('' + b.getMessage().getString())) ch = b }); if (ch) { zLog('soin sur : ' + ch.getMessage().getString()); ch.onPress() } }
    if (age > 9) { ZC.soinClic = false; Client.setScreen(null) }
    return
  }
  if (nom.indexOf('KnockdownNoticeScreen') >= 0) { if (age > 2) { if (!ZC.ecrans.kd) { ZC.ecrans.kd = 1; zShot('first_aid_avis') } zAppuyer(sc, /ok|compris|fermer|continuer/i) || Client.setScreen(null) } return }
  if (/TitleScreen|PauseScreen/.test(nom) && Client.level) { Client.setScreen(null); return }
  if (nom.indexOf('ChatScreen') >= 0) return
  // autre ecran (peage, livre, quetes, coffre...) : capture puis on le laisse 4 s
  if (!ZC.ecrans[nom]) { ZC.ecrans[nom] = 1; if (age > 1) zShot('ecran_' + nom.replace(/^.*\./, '').replace(/[^A-Za-z0-9]/g, '')) }
  if (ZC.peageChoix && /fr\.atheria\.hud\.Menus/.test(nom)) { if (age > 3) { var pc = ZC.peageChoix; ZC.peageChoix = null; zShot('peage_ecran_' + pc); zClic(sc, pc == 'payer' ? 0.34 : 0.66, 0.77, pc) } return }
  if (age > 9) { zLog('ecran ferme par le robot : ' + nom); try { sc.onClose() } catch (x) {} if (Client.screen == sc) Client.setScreen(null) }
}

// --- marche vers un point (vrai deplacement au clavier)
function zMarcher(x, z, nom, maxS) {
  return S('marche ' + nom, () => { ZC.marche = { x: x, z: z, depuis: Date.now(), dern: null, bloqueDepuis: 0 }; zKey('keyUp', true); zKey('keySprint', true) },
    { w: 10, max: (maxS || 90) * 20, mesure: true, until: () => {
      var p = Client.player; if (!p) return false
      var dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz)
      p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(5)
      var m = ZC.marche
      if (!m.dern || Math.abs(m.dern[0] - p.x) + Math.abs(m.dern[1] - p.z) > 0.6) { m.dern = [p.x, p.z]; m.bloqueDepuis = Date.now() }
      zKey('keyJump', Date.now() - m.bloqueDepuis > 700)
      if (Date.now() - m.bloqueDepuis > 12000) { zLog('MARCHE BLOQUEE ' + nom + ' a ' + zPos() + ' (reste ' + Math.round(d) + ' blocs)'); zShot('bloque_' + nom.replace(/\W/g, '')); return true }
      if (d < 2.5) { zLog('arrive ' + nom + ' en ' + ((Date.now() - m.depuis) / 1000).toFixed(1) + ' s'); return true }
      return false
    }, fin: () => zToutLacher() })
}

// --- suivre le chien guide (comme un joueur : on marche vers lui, il mene a la porte)
function zChien() { var c = null, p = Client.player; Client.level.entitiesForRendering().forEach(e => { if (!c && ('' + e.getType()).indexOf('chien_guide') >= 0) c = e }); return c }
function zSuivreChien(x, z, nom, maxS) {
  return S('suit le chien ' + nom, () => { ZC.marche = { depuis: Date.now(), dern: null, bloqueDepuis: Date.now(), sansChien: 0, maxEcart: 0, arrets: 0, tLog: 0 }; zKey('keySprint', false) },
    { w: 10, max: (maxS || 240) * 20, mesure: true, until: () => {
      var p = Client.player; if (!p) return false
      var m = ZC.marche, c = zChien(), ddx = x - p.x, ddz = z - p.z, dBut = Math.sqrt(ddx * ddx + ddz * ddz)
      if (dBut < 6) { zLog('arrive ' + nom + ' en ' + ((Date.now() - m.depuis) / 1000).toFixed(1) + ' s en suivant le chien (ecart max au chien ' + m.maxEcart.toFixed(1) + ' blocs)'); return true }
      if (!c) { m.sansChien++; zKey('keyUp', false); if (m.sansChien == 100) { zLog('CHIEN PERDU de vue 5 s a ' + zPos() + ' (reste ' + Math.round(dBut) + ' blocs)'); zShot('chien_perdu') } if (m.sansChien > 300) { zLog('CHIEN ABSENT 15 s : abandon du suivi'); return true } return false }
      m.sansChien = 0
      var dx = c.x - p.x, dz = c.z - p.z, d = Math.sqrt(dx * dx + dz * dz)
      if (d > m.maxEcart) m.maxEcart = d
      p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(8)
      zKey('keyUp', d > 3); zKey('keySprint', d > 9)
      if (!m.dern || Math.abs(m.dern[0] - p.x) + Math.abs(m.dern[1] - p.z) > 0.6) { m.dern = [p.x, p.z]; m.bloqueDepuis = Date.now() }
      zKey('keyJump', d > 3 && Date.now() - m.bloqueDepuis > 600)
      if (Date.now() - m.tLog > 10000) { m.tLog = Date.now(); zLog('suivi : chien a ' + d.toFixed(1) + ' blocs (' + Math.round(c.x) + ' ' + Math.round(c.y) + ' ' + Math.round(c.z) + '), but a ' + Math.round(dBut) + ' blocs') }
      if (d > 3 && Date.now() - m.bloqueDepuis > 15000) { zLog('SUIVI BLOQUE a ' + zPos() + ' (chien a ' + d.toFixed(1) + ' blocs, but a ' + Math.round(dBut) + ')'); zShot('suivi_bloque'); return true }
      if (d <= 3 && Date.now() - m.bloqueDepuis > 25000) { zLog('CHIEN IMMOBILE 25 s a ' + Math.round(c.x) + ' ' + Math.round(c.y) + ' ' + Math.round(c.z) + ' (but a ' + Math.round(dBut) + ' blocs)'); zShot('chien_immobile'); return true }
      return false
    }, fin: () => zToutLacher() })
}

// --- parler a un PNJ de quete (vraie interaction clic droit)
function zParler(tag, choix, nomCourt, place) {
  var etapes = []
  etapes.push(S('aller vers ' + nomCourt, () => {
    ZC.dlgNom = nomCourt; ZC.dlg.choix = choix || 1
    var r = (place.regard || 0) * Math.PI / 180, fx = -Math.sin(r), fz = Math.cos(r)
    var px = place.x + fx * 2.2, pz = place.z + fz * 2.2
    zCmd('tp @s ' + px.toFixed(2) + ' ' + (place.y + 0.2) + ' ' + pz.toFixed(2) + ' facing ' + place.x + ' ' + (place.y + 1.5) + ' ' + place.z)
  }, { w: 60 }))
  etapes.push(S('cherche ' + nomCourt, () => { ZC.res = null; zCmd('zzbeta pnj ' + tag); ZC.tPnj = 0 }, { w: 10, max: 400, until: () => {
    ZC.tPnj++
    if (ZC.tPnj % 20 == 5) { zLireRes() }
    var r = zRes()
    if (r && r.entite >= 0 && Client.level.getEntity(r.entite)) { ZC.parler = r; return true }
    if (ZC.tPnj % 60 == 59) zCmd('zzbeta pnj ' + tag)
    return false
  }, fin: () => {
    var r = zRes()
    if (!r || r.entite < 0) { zLog('PNJ ABSENT ' + tag + ' (' + nomCourt + ') ' + JSON.stringify(r)); ZC.parler = null; return }
    zLog('PNJ ' + tag + ' present : ' + r.nombre + ' entite(s), ecart a sa place ' + r.ecart + ' bloc(s), type ' + r.type + (r.nombre > 1 ? ' DOUBLON' : '') + (r.ecart > 2.5 ? ' ECARTE' : ''))
    zShot('pnj_' + nomCourt)
  } }))
  etapes.push(S('parle ' + nomCourt, () => {
    var r = ZC.parler; if (!r) return
    if (/bakoutoubo|rayek|kayssi|hajar|eniy/.test(nomCourt)) zFilm('dlg_' + nomCourt, 100)
    var e = Client.level.getEntity(r.entite); if (!e) { zLog('PNJ disparu cote client ' + tag); return }
    var p = Client.player, dx = e.x - p.x, dz = e.z - p.z, dy = (e.y + e.getEyeHeight()) - (p.y + p.getEyeHeight())
    p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(-Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI)
    var res = Client.gameMode.interact(p, e, ZH.MAIN_HAND)
    zLog('clic droit sur ' + nomCourt + ' -> ' + res + ' (distance ' + Math.sqrt(dx * dx + dz * dz).toFixed(1) + ')')
    ZC.tParle = Date.now(); ZC.nbAvant = ZC.nbDialogues; ZC.tOuvert = 0
  }, { w: 20, max: 3400, until: () => {
    if (!ZC.parler) return true
    if (ZC.nbDialogues > ZC.nbAvant && !ZC.tOuvert) { ZC.tOuvert = Date.now(); var dl = ZC.tOuvert - ZC.tParle; zLog('dialogue ' + nomCourt + ' ouvert ' + dl + ' ms apres le clic' + (dl > 1500 ? ' LENT' : '')) }
    if (ZC.nbDialogues > ZC.nbAvant) return Client.screen == null
    return Date.now() - ZC.tParle > 9000
  }, fin: () => {
    if (/bakoutoubo|rayek|kayssi|hajar|eniy/.test(nomCourt)) zFilmFin()
    if (ZC.parler && ZC.nbDialogues == ZC.nbAvant) {
      var pl = Client.player, hostiles = []
      Client.level.entitiesForRendering().forEach(e => { var ty = '' + e.getType(); if (e != pl && e.distanceTo(pl) < 24 && /spore:|hordes:|zombie|skeleton|creeper|spider/.test(ty) && e.isAlive()) hostiles.push(ty.replace(/^entity\./, '') + ' a ' + Math.round(e.distanceTo(pl))) })
      zLog('AUCUN DIALOGUE ouvert par le clic droit sur ' + nomCourt + ' ; hostiles a 24 blocs : ' + (hostiles.length ? hostiles.join(', ') : 'aucun'))
      zShot('sans_dialogue_' + nomCourt)
    }
  } }))
  return etapes
}

// blocs-entites charges autour du joueur (cote serveur), par type, et combien « tiquent »
function zCompterBE(nom) {
  zSp(p => {
    var lv = p.level, cx = p.getBlockX() >> 4, cz = p.getBlockZ() >> 4, c = {}, n = 0, ch = 0
    var BR = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
    for (var dx = -10; dx <= 10; dx++) for (var dz = -10; dz <= 10; dz++) {
      var k = lv.getChunkSource().getChunkNow(cx + dx, cz + dz)
      if (!k) continue
      ch++
      k.getBlockEntities().values().forEach(be => { var id = '' + BR.BLOCK_ENTITY_TYPE.getKey(be.getType()); c[id] = (c[id] || 0) + 1; n++ })
    }
    var l = Object.keys(c).sort((x, y) => c[y] - c[x]).slice(0, 25).map(x => x + '=' + c[x])
    zLog('BLOCS-ENTITES ' + nom + ' : ' + n + ' dans ' + ch + ' troncons charges (21x21) : ' + l.join(', '))
  })
}
// observation des habitants : releve toutes les 0,5 s la position de chaque PNJ (easy_npc) a 64 blocs
function zObserverPNJ(nom, x, y, z, yaw, pitch, heure, secs, film) {
  return [
    S('hb ' + nom + ' arrivee', () => { zCam(1); try { var SS = Java.loadClass('com.github.exopandora.shouldersurfing.api.client.ShoulderSurfing'), PP = Java.loadClass('com.github.exopandora.shouldersurfing.api.model.Perspective'); SS.getInstance().changePerspective(PP.FIRST_PERSON) } catch (x) { if (!ZC.ssErr) { ZC.ssErr = 1; zLog('vue a l epaule non changee : ' + x) } } zCmd('time set ' + heure); zCmd('tp @s ' + x + ' ' + y + ' ' + z + ' ' + yaw + ' ' + pitch) }, { w: 500 }),
    S('hb ' + nom, () => { if (film) zFilm('hab_' + nom, secs + 5); ZC.hb = { ents: {}, n: 0, tele: [], gliss: 0, mur: {}, doubl: {}, max: 0 } }, { w: 10, max: secs * 20 + 200, mesure: true, shot: 'hab_' + nom, until: () => {
      if (ZC.t % 10) return ZC.t >= secs * 20
      var H = ZC.hb, p = Client.player, vus = []
      Client.level.entitiesForRendering().forEach(e => {
        if (('' + e.getType()).indexOf('easy_npc') < 0 || e.distanceTo(p) > 64) return
        var id = e.getId(), a = H.ents[id]
        if (!a) a = H.ents[id] = { x: e.x, y: e.y, z: e.z, dist: 0, immobile: 0, nom: '' + e.getName().getString(), n: 0 }
        var dx = e.x - a.x, dz = e.z - a.z, dy = e.y - a.y, d = Math.sqrt(dx * dx + dz * dz)
        if (a.n > 0) {
          if (d > 4 || Math.abs(dy) > 3) H.tele.push(a.nom + ' ' + d.toFixed(1) + ' blocs en 0,5 s vers ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z))
          else { a.dist += d; if (d < 0.02) a.immobile++ }
          var marche = 0; try { marche = e.walkAnimation.speed() } catch (x) {}
          if (d > 0.25 && d <= 4 && marche < 0.05) H.gliss++
        }
        try { if (e.isInWall()) H.mur[a.nom] = 1 } catch (x) {}
        a.x = e.x; a.y = e.y; a.z = e.z; a.n++
        vus.push(e)
      })
      for (var i = 0; i < vus.length; i++) for (var j = i + 1; j < vus.length; j++) if (vus[i].distanceTo(vus[j]) < 0.35) H.doubl[vus[i].getName().getString() + ' / ' + vus[j].getName().getString()] = 1
      if (vus.length > H.max) H.max = vus.length
      H.n++
      return ZC.t >= secs * 20
    }, fin: () => {
      var H = ZC.hb, ids = Object.keys(H.ents), bouge = 0, fige = 0, plus = []
      ids.forEach(k => { var a = H.ents[k]; if (a.dist > 1.5) bouge++; if (a.n > 8 && a.dist < 0.05) fige++; plus.push([a.dist, a.nom]) })
      plus.sort((u, v) => v[0] - u[0])
      zLog('HABITANTS ' + nom + ' : ' + ids.length + ' PNJ vus (jusqu a ' + H.max + ' a la fois), ' + bouge + ' se deplacent, ' + fige + ' restent sur place ; teleportations ' + H.tele.length + (H.tele.length ? ' [' + H.tele.slice(0, 5).join(' ; ') + ']' : '') + ' ; glissements sans marche ' + H.gliss + ' ; dans un mur [' + Object.keys(H.mur).join(', ') + '] ; superposes [' + Object.keys(H.doubl).slice(0, 6).join(' ; ') + '] ; plus grands marcheurs : ' + plus.slice(0, 4).map(u => u[1] + ' ' + u[0].toFixed(0) + ' blocs').join(', '))
      if (film) zFilmFin()
    } })
  ]
}
function zInventaire(nom) { zSp(p => { var inv = [], I = p.getInventory(); for (var s = 0; s < 36; s++) { var it = I.getItem(s); if (!it.isEmpty()) inv.push(it.getCount() + 'x' + it.getItem()) } zLog('INVENTAIRE ' + nom + ' : ' + inv.join(', ')) }) }
// vehicules Immersive Vehicles charges cote serveur : nom, distance, nombre de ticks vecus (pour voir lesquels dorment)
function zListeVehicules(p) { var WW = Java.loadClass('mcinterface1211.WrapperWorld'), EV = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics'); var l = []; WW.getWrapperFor(p.level).getEntitiesOfType(EV).forEach(v => l.push(v)); return l }
function zVehiculeProche(p, avecSiege) { var best = null, d = 250; zListeVehicules(p).forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, dd = Math.sqrt(dx * dx + dz * dz); var ok = !avecSiege; if (avecSiege) v.allParts.forEach(q => { if (('' + q).indexOf('PartSeat') >= 0) ok = true }); if (ok && dd < d) { d = dd; best = v } }); return best }
function zVehicules(nom) { zSp(p => { var l = zListeVehicules(p), s = []; ZC.vhPrec = ZC.vhPrec || {}; var actifs = 0, endormis = 0; l.forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, dd = Math.round(Math.sqrt(dx * dx + dz * dz)), id = '' + v.uniqueUUID, t = Number(v.ticksExisted), av = ZC.vhPrec[id]; var delta = av == null ? null : t - av; ZC.vhPrec[id] = t; if (delta != null) { if (delta > 100) actifs++; else endormis++ } s.push(v.definition.systemName + ' a ' + dd + ' blocs' + (delta == null ? '' : ' +' + delta)) }); s.sort(); zLog('VEHICULES ' + nom + ' : ' + l.length + ' charges' + (actifs + endormis ? ' ; depuis le releve precedent : ' + actifs + ' ont tique normalement, ' + endormis + ' presque pas' : '') + ' ; ' + s.slice(0, 30).join(', ')) }) }
// met en main la premiere case de la barre qui contient cet objet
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
function zEtatConteneur(nom, positions) {
  zSp(p => {
    var BP = Java.loadClass('net.minecraft.core.BlockPos'), lv = p.level, l = []
    positions.forEach(q => {
      var pos = new BP(q[0], q[1], q[2]), be = lv.getBlockEntity(pos)
      if (!be) { l.push(q.join(',') + ' : PAS de bloc-entite (' + lv.getBlockState(pos).getBlock() + ')'); return }
      var n = be.saveWithoutMetadata(lv.registryAccess())
      var inv = n.contains('Inventory') ? ('' + n.getCompound('Inventory')).substring(0, 90) : ''
      l.push(q.join(',') + ' : controleur=' + (n.contains('Controller') ? ('' + n.get('Controller')) : 'lui-meme') + ' taille=' + n.getInt('Size') + ' longueur=' + n.getInt('Length') + (n.contains('Uninitialized') ? ' NON INITIALISE' : '') + ' etat=' + lv.getBlockState(pos) + (inv ? ' inv=' + inv : ''))
    })
    var tiq = 0; try { tiq = lv.getChunkAt(new BP(positions[0][0], positions[0][1], positions[0][2])).getBlockEntities().size() } catch (e) {}
    zLog('CONTENEUR ' + nom + ' : ' + l.join(' | '))
  })
}
function S(n, a, o) { o = o || {}; return { n: n, a: a, w: o.w || 20, max: o.max || ((o.w || 20) + 1200), until: o.until, shot: o.shot, mesure: o.mesure, fin: o.fin, film: o.film } }
function zFilm(nom, s) { zLog('FILM ' + nom + ' ' + s) }
function zFilmFin() { zLog('FILMFIN') }

// --- boucle de quetes : une quete par tour, dialogues reels quand une etape vient d'un PNJ
function zBoucleQuetes(chapitres, budgetMin, nom) {
  return S('quetes ' + nom, () => { ZC.budgetQ = Date.now() + budgetMin * 60000; zLog('BOUCLE QUETES ' + nom + ' (' + chapitres + '), budget ' + budgetMin + ' min') }, { w: 1, fin: () => { zInsererTourQuete(chapitres, nom) } })
}
function zInsererTourQuete(chapitres, nom) {
  if (Date.now() > ZC.budgetQ) { zLog('BUDGET QUETES ' + nom + ' epuise'); zCmd('zzbeta forces'); return }
  var tour = [S('q ' + nom, () => { ZC.res = null; zCmd('zzbeta q ' + ('' + chapitres).split(',').join('+')) }, { w: 25, fin: () => zLireRes() }),
    S('q-lecture ' + nom, () => {}, { w: 15, max: 200, until: () => zRes() != null, fin: () => {
      var r = zRes() || {}
      if (r.fin) { zLog('QUETES ' + nom + ' : rien de plus a faire'); zCmd('zzbeta forces'); return }
      if (r.erreur) { zLog('ERREUR bot ' + r.erreur); return }
      var suite = []
      if (r.parler) {
        var c = 1, m = /#(\d+)$/.exec(r.parler.ou || ''); if (m) c = Number(m[1])
        suite = suite.concat(zParler(r.parler.tag, c, r.parler.did, r.parler))
        suite.push(S('verif etape ' + r.parler.stage, () => zSp(p => zLog((p.tags.contains(r.parler.stage) ? 'ETAPE OBTENUE ' : 'ETAPE NON OBTENUE ') + r.parler.stage + ' par le dialogue ' + r.parler.did)), { w: 10 }))
      }
      suite.push(S('suite ' + nom, () => {}, { w: 30, fin: () => zInsererTourQuete(chapitres, nom) }))
      ETAPES.splice.apply(ETAPES, [ZC.i + 1, 0].concat(suite))
    } })]
  ETAPES.splice.apply(ETAPES, [ZC.i + 1, 0].concat(tour))
}

// --- scenario
var PNJ_HAMEAU = { x: 2413.5, y: 67, z: -2762.5, regard: 45 }
var ETAPES = [
  { ph: 'arrivee' },
  // 0. arrivee : le serveur deroule l'intro (video, zoom, reveil, chien)
  S('arrivee', () => { zLog('ENTREE dans le monde, ' + zPos() + ', memoire ' + zMem()); zFilm('01_arrivee_intro', 170) }, { w: 40, mesure: true }),
  S('intro (video + zoom + reveil)', () => { ZC.tIntro = Date.now() }, { w: 200, max: 20 * 200, mesure: true, until: () => {
    // fin : plus de video ni de cinematique depuis 12 s
    if (Client.screen != null) { ZC.tCalme = Date.now(); return false }
    if (!ZC.vuIntro) { if (Date.now() - ZC.tIntro > 100000) { zLog('INTRO ABSENTE : ni video ni cinematique en 100 s'); return true } return false }
    return Date.now() - (ZC.tCalme || ZC.tIntro) > 12000
  }, fin: () => zLog('intro terminee en ' + Math.round((Date.now() - ZC.tIntro) / 1000) + ' s') }),
  S('reveil observe', () => { zCam(1) }, { w: 300, mesure: true, shot: '02_reveil' }),
  S('film fin', () => zFilmFin(), { w: 10 }),
  S('chien', () => zSp(p => {
    var J = Java.loadClass('net.minecraft.world.phys.AABB'), l = []
    p.level.getEntities(null, new J(p.x - 30, p.y - 10, p.z - 30, p.x + 30, p.y + 10, p.z + 30)).forEach(e => { var t = '' + e.getType(); if (/wolf|dog|chien/.test(t) || e.tags.contains('atheria_chien')) l.push(t + ' a ' + Math.round(e.distanceTo(p)) + ' blocs tags=' + e.tags) })
    zLog('CHIEN : ' + (l.length ? l.join(' ; ') : 'AUCUN chien a 30 blocs'))
    zLog('etat joueur : vie ' + p.health + ' faim ' + p.foodData.foodLevel + ' tags ' + p.tags)
    var inv = [], I = p.getInventory(); for (var s = 0; s < 41; s++) { var it = I.getItem(s); if (!it.isEmpty()) inv.push(s + '=' + it.getCount() + 'x' + it.getItem() + ' « ' + it.getHoverName().getString() + ' »') }
    zLog('INVENTAIRE au reveil : ' + inv.join(' ; '))
  }), { w: 20, shot: '03_chien' }),
  { ph: 'hameau' },
  // 1. Bakoutoubo, a pied
  S('protection test', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true') }, { w: 5 }),
  zMarcher(2412.5, -2760.5, 'vers Bakoutoubo', 40)
].concat(zParler('dialogue.bakoutoubo', 1, 'bakoutoubo', PNJ_HAMEAU)).concat([
  // 2. suivre le chien vers la porte RN1 de Longoni (Rayek), a pied
  S('film route', () => zFilm('02_route_longoni', 300), { w: 5 }),
  zSuivreChien(2479.5, -2953.5, 'porte RN1 (Rayek)', 300),
  S('film route fin', () => zFilmFin(), { w: 10 })
]).concat(zParler('dialogue.brigadier_rayek', 1, 'rayek', { x: 2479.5, y: 66, z: -2953.5, regard: -90 })).concat([
  S('photo carte', () => zFilm('03_carte_survivant', 25), { w: 300, shot: '04_carte_survivant', mesure: true }),
  S('film photo fin', () => zFilmFin(), { w: 10 }),
  S('etat apres Rayek', () => zSp(p => { zLog('apres Rayek : tags ' + p.tags + ' ; carte ' + p.persistentData.getBoolean('atheria_accueil_carte')); var inv = [], I = p.getInventory(); for (var s = 0; s < 41; s++) { var it = I.getItem(s); if (!it.isEmpty()) inv.push(s + '=' + it.getCount() + 'x' + it.getItem() + ' « ' + it.getHoverName().getString() + ' »') } zLog('INVENTAIRE apres Rayek : ' + inv.join(' ; ')) }), { w: 10 }),
  { ph: 'quetes' },
  // 3. quetes de l'histoire, dans l'ordre, avec les vrais dialogues
  S('audit', () => zCmd('zzbeta audit'), { w: 60 }),
  zBoucleQuetes('prologue', 8, 'prologue'),
  zBoucleQuetes('prologue,ch1', 12, 'chapitre 1'),
  zBoucleQuetes('prologue,ch1,ch2', 12, 'chapitre 2'),
  zBoucleQuetes('prologue,ch1,ch2,ch3', 10, 'chapitre 3'),
  zBoucleQuetes('prologue,ch1,ch2,ch3,ch4', 10, 'chapitre 4'),
  zBoucleQuetes('prologue,ch1,ch2,ch3,ch4,ch5,final', 12, 'chapitre 5 et final'),
  { ph: 'annexes' },
  zBoucleQuetes('survie,exploration,metiers,contrats,archives,puffs,eniy', 10, 'quetes annexes'),
  S('bilan quetes', () => zCmd('zzbeta forces'), { w: 20 })
]).concat([{ ph: 'verif' }, S('verif jour', () => { zCmd('time set 6000'); zCmd('effect give @s minecraft:resistance infinite 4 true') }, { w: 40 })])
  .concat(zParler('dialogue.zaida', 2, 'zaida', { x: -1025.5, y: 73, z: -829.5, regard: 180 }))
  .concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))
  .concat([S('pause calme', () => {}, { w: 240 })]).concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))
  .concat([S('pause calme 2', () => {}, { w: 240 })]).concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))
  .concat(zParler('dialogue.iwania', 1, 'iwania', { x: -949.5, y: 68, z: -989.5, regard: 180 }))
  .concat(zParler('dialogue.angellow', 1, 'angellow', { x: -807.5, y: 65, z: -931.5, regard: 0 }))
  .concat([{ ph: 'pnj' }]).concat(
  // 4. tous les PNJ de quete (presence, place, dialogue reel)
  BETA_D.pnj.reduce((l, e) => l.concat(zParler(e.tag, 1, e.tag.replace(/^\w+\./, ''), e)), [])
).concat([
  { ph: 'situations' },
  // 5. situations
  S('situations', () => { zCmd('tp @s 2408.5 66 -2759.5'); zCmd('effect clear @s'); zCmd('gamemode survival @s') }, { w: 100 }),
  S('nuit', () => { zFilm('10_nuit_horde', 90); zCmd('test nuit') }, { w: 200, mesure: true, shot: '10_nuit' }),
  S('horde', () => { zCmd('effect give @s minecraft:resistance infinite 2 true'); zCmd('test horde') }, { w: 900, mesure: true, shot: '11_horde' }),
  S('horde fin', () => { zFilmFin(); zSp(p => { var n = 0; p.level.getEntities().forEach(e => { if (/spore:|hordes:|zombie/.test('' + e.getType()) && e.distanceTo(p) < 80) n++ }); zLog('infectes a 80 blocs pendant la horde : ' + n) }) }, { w: 20 }),
  S('combat', () => {
    zFilm('11_combat', 40); zCmd('effect clear @s'); zCmd('test jour'); zCmd('tp @s 2484 68 -2862'); zCmd('give @s minecraft:iron_sword')
    Client.player.getInventory().selected = 0
  }, { w: 80 }),
  S('combat ennemis', () => { zCmd('execute at @s run summon spore:inf_human ~4 ~ ~ {Tags:["zzbeta_combat"]}'); zCmd('execute at @s run summon minecraft:zombie ~-4 ~ ~2 {Tags:["zzbeta_combat"]}'); zSp(p => { var I = p.getInventory(); for (var s = 0; s < 9; s++) if (('' + I.getItem(s).getItem()).indexOf('iron_sword') >= 0) { p.getInventory().selected = s; zLog('epee en main, case ' + s) } }) }, { w: 20 }),
  S('combat coups', () => { ZC.coups = 0; ZC.tCombat = Date.now() }, { w: 100, max: 900, mesure: true, until: () => {
    var p = Client.player, cible = null, d = 9
    Client.level.entitiesForRendering().forEach(e => { var t = '' + e.getType(); if ((/inf_human|zombie/.test(t)) && e.isAlive() && e.distanceTo(p) < d) { d = e.distanceTo(p); cible = e } })
    if (!cible) return ZC.coups > 0 || Date.now() - ZC.tCombat > 12000
    var dx = cible.x - p.x, dz = cible.z - p.z
    p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); zKey('keyUp', d > 2.5)
    if (d < 3.2 && p.getAttackStrengthScale(0) > 0.95) { Client.gameMode.attack(p, cible); p.swing(ZH.MAIN_HAND); ZC.coups++ }
    return false
  }, fin: () => { zToutLacher(); zLog('combat : ' + ZC.coups + ' coups, vie ' + Client.player.health); zFilmFin() } }),
  S('mort', () => { zFilm('12_mort', 40); ZC.mortVue = false; zCmd('kill @s') }, { w: 60, max: 600, until: () => Client.screen == null && Client.player && Client.player.isAlive(), shot: '13_apres_mort' }),
  S('apres mort', () => { zFilmFin(); zSp(p => zLog('apres mort : ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' vie ' + p.health)) }, { w: 100, mesure: true }),
  S('peage refus', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tp @s 1590 70 -60'); ZC.peageChoix = 'refuser' }, { w: 200 }),
  S('peage refus 2', () => { zFilm('13_peage_refus', 40); zCmd('test coupeurs') }, { w: 600, mesure: true, shot: '14_peage_refus' }),
  S('peage payer', () => { zFilmFin(); zCmd('give @s atheria:bon_caf 64'); ZC.peageChoix = 'payer'; zCmd('test coupeurs') }, { w: 300, shot: '15_peage_paye' }),
  S('peage etat', () => zSp(p => zLog('peage : laissez-passer jusqu a ' + p.persistentData.getLong('atheria_laissez_passer') + ', bons ' + p.inventory.countItem('atheria:bon_caf'))), { w: 10 }),
  S('tempete', () => { zCmd('tp @s 2360 70 -3000'); zFilm('14_tempete', 40); zCmd('test tempete') }, { w: 500, mesure: true, shot: '16_tempete' }),
  S('tempete fin', () => { zFilmFin(); zCmd('test tempete fin') }, { w: 60 }),
  S('lune de sang', () => { zFilm('15_lune_sang', 60); zCmd('test lune sang') }, { w: 400, mesure: true, shot: '17_lune_sang' }),
  S('lune cine', () => zCmd('test lune cine sang'), { w: 400, mesure: true }),
  S('lune fin', () => { zFilmFin(); zCmd('test lune fin'); zCmd('test jour') }, { w: 60 }),
  S('zoom connexion', () => { zFilm('16_zoom', 20); zCmd('test zoom') }, { w: 300, mesure: true }),
  S('gaz', () => { zFilmFin(); zCmd('test gaz') }, { w: 100, shot: '18_gaz' }),
  S('cargaison', () => zCmd('test cargaison'), { w: 200, shot: '19_cargaison' }),
  S('prime', () => { zCmd('test cargaison fin'); zCmd('test prime') }, { w: 120, shot: '20_prime' }),
  S('prime fin', () => { zCmd('test prime fin'); zCmd('test zone') }, { w: 60, shot: '21_zone' }),
  { ph: 'situations2' },
  // 5 bis. mort avec le vrai bouton, cadavre, peage (refus, riposte, paiement), combat en pleine nature
  S('s2 depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2484 68 -2862 0 0'); zCmd('give @s minecraft:bread 3'); zCmd('give @s atheria:bon_caf 20') }, { w: 100 }),
  S('s2 mort', () => { zFilm('20_mort_revenir', 45); ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir'; zSp(p => zLog('avant mort : ' + p.inventory.countNonEmpty() + ' piles')); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('s2 apres mort', () => { zFilmFin(); zSp(p => zLog('apres mort (bouton Revenir) : ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' vie ' + p.health + ' piles ' + p.inventory.countNonEmpty())) }, { w: 60 }),
  S('s2 cadavre', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tp @s 2484 68 -2860 0 20') }, { w: 100, shot: '20_cadavre', fin: () => zSp(p => {
    var J = Java.loadClass('net.minecraft.world.phys.AABB'), l = []
    p.level.getEntities(null, new J(p.x - 12, p.y - 6, p.z - 12, p.x + 12, p.y + 6, p.z + 12)).forEach(e => { var t = '' + e.getType(); if (!e.isPlayer() && /corpse|grave|tomb|item/.test(t)) l.push(t + ' a ' + Math.round(e.distanceTo(p))) })
    zLog('CADAVRE pres du lieu de la mort : ' + (l.length ? l.join(' ; ') : 'RIEN (ni cadavre ni objets au sol)'))
  }) }),
  S('s2 peage arrivee', () => { zCmd('clear @s atheria:bon_caf'); zCmd('tp @s 1590 70 -60 -90 0'); zCmd('give @s minecraft:iron_sword') }, { w: 160 }),
  S('s2 peage refus', () => { zFilm('21_peage_refus_riposte', 60); ZC.peageChoix = 'refuser'; zCmd('test coupeurs') }, { w: 160, max: 500, until: () => Client.screen == null }),
  S('s2 riposte', () => { zCmd('effect give @s minecraft:resistance infinite 2 true'); ZC.coups = 0; ZC.tCombat = Date.now(); zSp(p => { var I = p.getInventory(); for (var s = 0; s < 9; s++) if (('' + I.getItem(s).getItem()).indexOf('iron_sword') >= 0) I.selected = s }) }, { w: 100, max: 700, mesure: true, until: () => {
    var p = Client.player, cible = null, d = 14
    Client.level.entitiesForRendering().forEach(e => { var t = '' + e.getType(); if (/easy_npc/.test(t) && e.isAlive() && e.distanceTo(p) < d) { d = e.distanceTo(p); cible = e } })
    if (!cible) return Date.now() - ZC.tCombat > 15000
    var dx = cible.x - p.x, dz = cible.z - p.z, dy = (cible.y + 1.2) - (p.y + 1.6)
    p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(-Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI); zKey('keyUp', d > 2.5); zKey('keySprint', d > 5)
    if (d < 3.2 && p.getAttackStrengthScale(0) > 0.95) { Client.gameMode.attack(p, cible); p.swing(ZH.MAIN_HAND); ZC.coups++ }
    return Date.now() - ZC.tCombat > 30000
  }, fin: () => { zToutLacher(); zLog('riposte contre les Coupeurs : ' + ZC.coups + ' coups portes, vie ' + Client.player.health); zFilmFin() } }),
  S('s2 peage payer', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('give @s atheria:bon_caf 64'); zFilm('22_peage_payer', 30); ZC.peageChoix = 'payer' }, { w: 40 }),
  S('s2 peage payer 2', () => zCmd('test coupeurs'), { w: 160, max: 500, until: () => Client.screen == null }),
  S('s2 peage etat', () => { zFilmFin(); zSp(p => zLog('peage paye : laissez-passer ' + (p.persistentData.getLong('atheria_laissez_passer') > Date.now() ? 'ACTIF' : 'ABSENT') + ', bons restants ' + p.inventory.countItem('atheria:bon_caf'))) }, { w: 40 }),
  S('s2 nature', () => { zCmd('effect clear @s'); zCmd('spreadplayers 1750 -400 0 6 false @s'); zCmd('time set 6000') }, { w: 200 }),
  S('s2 combat ennemis', () => { zFilm('23_combat_nature', 45); zCmd('execute at @s run summon spore:inf_human ~5 ~1 ~ {Tags:["zzbeta_combat"]}'); zCmd('execute at @s run summon minecraft:zombie ~-5 ~1 ~3 {Tags:["zzbeta_combat"]}'); zSp(p => { var I = p.getInventory(); for (var s = 0; s < 9; s++) if (('' + I.getItem(s).getItem()).indexOf('iron_sword') >= 0) I.selected = s; zLog('lieu du combat ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z)) }) }, { w: 30 }),
  S('s2 combat', () => { ZC.coups = 0; ZC.tCombat = Date.now(); ZC.vus = 0 }, { w: 100, max: 900, mesure: true, until: () => {
    var p = Client.player, cible = null, d = 20
    Client.level.entitiesForRendering().forEach(e => { var t = '' + e.getType(); if (/inf_human|zombie/.test(t) && !/zombieawareness/.test(t) && e.isAlive() && e.distanceTo(p) < d) { d = e.distanceTo(p); cible = e } })
    if (!cible) { if (ZC.vus > 0 || Date.now() - ZC.tCombat > 12000) return true; return false }
    ZC.vus++
    var dx = cible.x - p.x, dz = cible.z - p.z, dy = (cible.y + 1.2) - (p.y + 1.6)
    p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(-Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI); zKey('keyUp', d > 2.5)
    if (d < 3.2 && p.getAttackStrengthScale(0) > 0.95) { Client.gameMode.attack(p, cible); p.swing(ZH.MAIN_HAND); ZC.coups++ }
    return false
  }, fin: () => { zToutLacher(); zLog('combat nature : ' + ZC.coups + ' coups portes, ennemis vus ' + (ZC.vus > 0) + ', vie ' + Client.player.health); zFilmFin() } }),
  S('s2 gaz', () => zCmd('test gaz'), { w: 100, shot: '18_gaz' }),
  S('s2 cargaison', () => zCmd('test cargaison'), { w: 200, shot: '19_cargaison' }),
  S('s2 prime', () => { zCmd('test cargaison fin'); zCmd('test prime') }, { w: 120, shot: '20_prime' }),
  S('s2 prime fin', () => { zCmd('test prime fin'); zCmd('test zone') }, { w: 60, shot: '21_zone' }),
  { ph: 'perf2' },
  // 6 bis. mesures SANS film (le film coute des images) : jour, nuit, horde, tempete, arrivee a Longoni
  S('remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('apres remise a neuf', () => zCmd('kill @e[type=item,distance=..6]'), { w: 60 }),
  S('p2 hameau jour', () => { zCam(1); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2411 67 -2752 180 0') }, { w: 500, mesure: true }),
  S('p2 hameau nuit', () => zCmd('test nuit'), { w: 400, mesure: true }),
  S('p2 hameau horde', () => zCmd('test horde'), { w: 600, mesure: true }),
  S('p2 Longoni jour', () => { zCmd('time set 6000'); zCmd('tp @s 2420 75 -3000 0 0') }, { w: 500, mesure: true }),
  S('p2 Longoni tempete', () => zCmd('test tempete'), { w: 500, mesure: true }),
  S('p2 tempete fin', () => zCmd('test tempete fin'), { w: 100 }),
  S('p2 loin de Longoni', () => zCmd('tp @s 2486 68 -2700 180 5'), { w: 300, mesure: true }),
  S('p2 arrivee Longoni 1', () => { zKey('keyUp', true); zKey('keySprint', true) }, { w: 500, mesure: true, until: () => { var p = Client.player; p.setYRot(-Math.atan2(2488 - p.x, -2931 - p.z) * 180 / Math.PI); return p.z < -2925 }, max: 1400, fin: () => zToutLacher() }),
  S('p2 retour', () => zCmd('tp @s 2486 68 -2700 180 5'), { w: 600, mesure: true }),
  S('p2 arrivee Longoni 2', () => { zKey('keyUp', true); zKey('keySprint', true) }, { w: 500, mesure: true, until: () => { var p = Client.player; p.setYRot(-Math.atan2(2488 - p.x, -2931 - p.z) * 180 / Math.PI); return p.z < -2925 }, max: 1400, fin: () => zToutLacher() }),
  { ph: 'vehicule' },
  // 10. vehicules : station-service, etat des vehicules poses (qui tique, qui dort), monter et descendre
  S('vh depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2588 70 -2850 0 10') }, { w: 200, shot: '60_station_longoni' }),
  S('vh pompe', () => zCmd('test pompe'), { w: 100, shot: '61_pompe' }),
  S('vh Longoni', () => zCmd('tp @s 2420 75 -3000 0 0'), { w: 300 }),
  S('vh releve 1', () => zVehicules('releve 1'), { w: 200 }),
  S('vh releve 2 (10 s plus tard)', () => zVehicules('releve 2'), { w: 40 }),
  S('vh approche', () => zSp(p => { var v = zVehiculeProche(p, true); if (!v) { zLog('VEHICULE : aucun avec un siege a 250 blocs'); return } ZC.vh = [v.position.x, v.position.y, v.position.z]; p.server.getCommands().performPrefixedCommand(p.createCommandSourceStack().withPermission(4).withSuppressedOutput(), 'tp @s ' + (v.position.x + 3).toFixed(1) + ' ' + (v.position.y + 1).toFixed(1) + ' ' + v.position.z.toFixed(1)); zLog('VEHICULE choisi : ' + v.definition.systemName + ' a ' + Math.round(v.position.x) + ' ' + Math.round(v.position.y) + ' ' + Math.round(v.position.z) + ', ' + v.allParts.size() + ' pieces, tiques ' + v.ticksExisted) }), { w: 120, shot: '62_vehicule_proche' }),
  S('vh monter', () => { zFilm('50_vehicule', 40); zSp(p => { var v = zVehiculeProche(p, true); if (!v) return; var WP = Java.loadClass('mcinterface1211.WrapperPlayer'), siege = null; v.allParts.forEach(q => { if (!siege && ('' + q).indexOf('PartSeat') >= 0) siege = q }); var r = siege.setRider(WP.getWrapperFor(p), true); zLog('VEHICULE monter -> ' + r + ' ; tiques avant ' + v.ticksExisted); ZC.vhT = Number(v.ticksExisted) }) }, { w: 160, shot: '63_dans_le_vehicule' }),
  S('vh assis', () => zSp(p => { var v = zVehiculeProche(p, true); if (!v) return; var a = false; v.allParts.forEach(q => { if (q.rider != null) a = true }); zLog('VEHICULE apres 8 s assis : passager=' + a + ', tiques ' + v.ticksExisted + ' (+' + (Number(v.ticksExisted) - ZC.vhT) + ' en 8 s, 160 attendus), monture du joueur ' + (p.getVehicle() ? p.getVehicle().getType() : 'aucune')) }), { w: 20 }),
  S('vh descendre', () => zSp(p => { var v = zVehiculeProche(p, true); if (!v) return; v.allParts.forEach(q => { if (q.rider != null) q.removeRider() }); zLog('VEHICULE descente demandee') }), { w: 100, shot: '64_descendu', fin: () => { zFilmFin(); zSp(p => zLog('VEHICULE apres descente : monture ' + (p.getVehicle() ? p.getVehicle().getType() : 'aucune') + ' position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z))) } }),
  S('vh eloignement', () => zCmd('tp @s 2411 67 -2752 180 0'), { w: 400 }),
  S('vh releve 3 (loin, 20 s)', () => zVehicules('releve 3 depuis le hameau'), { w: 200 }),
  S('vh releve 4 (10 s plus tard)', () => zVehicules('releve 4 depuis le hameau'), { w: 40 }),
  { ph: 'commerce' },
  // 9. Eniy (boutique, vente), contrats, carte, carnet, livre de quetes, inventaire
  S('cm depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('clear @s'); zCmd('give @s atheria:bon_caf 60'); zCmd('give @s atheria:echantillon_spore 4'); zCmd('give @s minecraft:rotten_flesh 12'); zFilm('40_eniy', 120) }, { w: 40 })
]).concat(zParler('dialogue.eniy', 1, 'eniy', { x: 2525.5, y: 64, z: -3114.5, regard: 0 })).concat([
  S('cm bons avant', () => zInventaire('avant achat'), { w: 20 }),
  S('cm tarifs', () => zCmd('atheria_eniy @s tarifs'), { w: 120, shot: '40_eniy_tarifs' }),
  S('cm boutique', () => zCmd('atheria_eniy @s boutique'), { w: 160, shot: '41_eniy_boutique' }),
  S('cm acheter ration', () => zCmd('eniy acheter ration'), { w: 60, fin: () => zInventaire('apres achat d une ration') }),
  S('cm acheter fusil (stade trop bas ?)', () => zCmd('eniy acheter 556'), { w: 60, shot: '42_eniy_refus', fin: () => zInventaire('apres demande de 5,56 mm') }),
  S('cm vendre', () => zCmd('eniy vendre'), { w: 80, shot: '43_eniy_vente', fin: () => { zInventaire('apres vente du butin'); zFilmFin() } }),
  S('cm contrats', () => zCmd('contrats'), { w: 120, shot: '44_contrats' }),
  S('cm carte', () => zCmd('carte'), { w: 160, shot: '45_carte' }),
  S('cm carnet', () => zCmd('carnet'), { w: 160, shot: '46_carnet' }),
  S('cm quetes', () => { try { Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile').openGui() } catch (x) { zLog('ERREUR livre de quetes ' + x) } }, { w: 160, shot: '47_livre_quetes' }),
  S('cm inventaire', () => { try { var IS = Java.loadClass('net.minecraft.client.gui.screens.inventory.InventoryScreen'); Client.setScreen(new IS(Client.player)) } catch (x) { zLog('ERREUR inventaire ' + x) } }, { w: 160, shot: '48_inventaire' }),
  S('cm bug', () => zCmd('bug'), { w: 80, shot: '49_bug' }),
  S('cm test', () => zCmd('test'), { w: 80, shot: '50_test' }),
  { ph: 'habitants' },
  // 8. habitants des villes : on se poste et on regarde vivre (deplacements, glissements, teleportations, PNJ dans un mur, doublons)
  S('hb depart', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('weather clear') }, { w: 20 })
]).concat(zObserverPNJ('longoni_porte_matin', 2480.5, 67, -2912.5, -90, 0, 1000, 45, true))
 .concat(zObserverPNJ('longoni_porte_journee', 2480.5, 67, -2912.5, -90, 0, 6000, 35, false))
 .concat(zObserverPNJ('longoni_qg_journee', 2360.5, 68, -3046.5, 180, 5, 6000, 35, true))
 .concat(zObserverPNJ('longoni_ateliers_journee', 2367.5, 69, -3080.5, 180, 5, 7000, 35, false))
 .concat(zObserverPNJ('longoni_porte_soir', 2480.5, 67, -2912.5, -90, 0, 11500, 40, true))
 .concat(zObserverPNJ('longoni_porte_nuit', 2480.5, 67, -2912.5, -90, 0, 14500, 40, true))
 .concat(zObserverPNJ('coconi_journee', -978.5, 72, -872.5, 180, 5, 6000, 35, true))
 .concat(zObserverPNJ('majicavo_journee', 2400.5, 80, -2000.5, 0, 10, 6000, 35, false))
 .concat(zObserverPNJ('peage_journee', 1605.5, 70, -50.5, -90, 5, 6000, 35, true))
 .concat([
  { ph: 'survie' },
  // 7. survie au quotidien : soif, blessures et soins, air toxique et masque, arme a feu et bruit, dormir
  S('sv depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('clear @s'); zCmd('tp @s 2484 68 -2862 0 0') }, { w: 120 }),
  S('sv remise a neuf', () => { ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir'; zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('sv retour route', () => { zCmd('clear @s'); zCmd('tp @s 2484 68 -2862 0 0') }, { w: 100 }),
  S('sv etat depart', () => zEtatSurvie('depart'), { w: 20 }),
  S('sv soif attente', () => { zFilm('30_soif_soins', 110); zCmd('effect give @s minecraft:hunger 20 60 true') }, { w: 400, fin: () => zEtatSurvie('apres 20 s de faim forcee (la soif doit avoir baisse)') }),
  S('sv boire prep', () => { zCmd('effect clear @s'); zCmd('give @s minecraft:potion[minecraft:potion_contents={potion:"minecraft:water"}] 2'); zCmd('give @s minecraft:bread 4') }, { w: 30, fin: () => zMain('potion') }),
  S('sv boire', () => zKey('keyUse', true), { w: 60, shot: '30_boire', fin: () => { zKey('keyUse', false); zEtatSurvie('apres avoir bu une bouteille d eau') } }),
  S('sv manger prep', () => zMain('bread'), { w: 10 }),
  S('sv manger', () => zKey('keyUse', true), { w: 50, fin: () => { zKey('keyUse', false); zEtatSurvie('apres avoir mange du pain') } }),
  S('sv chute', () => zCmd('tp @s ~ ~11 ~'), { w: 60, shot: '31_apres_chute', fin: () => zEtatSurvie('apres une chute de 11 blocs') }),
  S('sv bandage prep', () => zCmd('give @s firstaid:bandage 3'), { w: 20, fin: () => zMain('bandage') }),
  S('sv bandage', () => { ZC.soinClic = false; Client.gameMode.useItem(Client.player, ZH.MAIN_HAND) }, { w: 80, shot: '32_soin_choix' }),
  S('sv bandage maintien', () => zKey('keyUse', true), { w: 70, shot: '32_soin_en_cours', fin: () => zKey('keyUse', false) }),
  S('sv bandage effet', () => {}, { w: 200, fin: () => zEtatSurvie('10 s apres le bandage (maintenu 3,5 s)') }),
  S('sv soif fin', () => zFilmFin(), { w: 10 }),
  // air toxique en zone rouge (Mamoudzou centre), sans puis avec masque
  S('sv air', () => { zCmd('tp @s 2920 80 -890 90 0'); zFilm('31_air_toxique', 60) }, { w: 120, shot: '33_air_entree' }),
  S('sv air sans masque', () => {}, { w: 280, shot: '34_air_sans_masque', fin: () => zEtatSurvie('zone rouge sans masque depuis 20 s') }),
  S('sv air masque', () => { zCmd('give @s atheria:masque_artisanal'); zCmd('give @s atheria:filtre 2') }, { w: 200, shot: '35_air_masque', fin: () => { zEtatSurvie('zone rouge avec masque artisanal et filtre depuis 10 s'); zFilmFin() } }),
  // arme a feu : dans la nature, tir sur un infecte, rechargement, bruit
  S('sv tir depart', () => { zCmd('effect clear @s'); zCmd('clear @s'); zCmd('spreadplayers 1750 -400 0 6 false @s'); zCmd('time set 6000') }, { w: 160 }),
  S('sv tir arme', () => { zCmd('effect give @s minecraft:resistance infinite 2 true'); zCmd('give @s tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:glock_17",GunCurrentAmmoCount:17}]'); zCmd('give @s tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}] 40') }, { w: 30, fin: () => { zMain('modern_kinetic_gun'); zCompterInfectes('avant les tirs') } }),
  S('sv tir cible', () => { zFilm('32_tir', 60); var p = Client.player, r = p.getYRot() * Math.PI / 180; zCmd('execute at @s run summon spore:inf_human ~40 ~2 ~ {Tags:["zzbeta_tir"],PersistenceRequired:1b}'); zCmd('execute at @s run summon spore:inf_human ~-45 ~2 ~10 {Tags:["zzbeta_tir"],PersistenceRequired:1b}'); zCmd('summon minecraft:zombie ' + (p.x - Math.sin(r) * 10).toFixed(1) + ' ' + (p.y + 1).toFixed(1) + ' ' + (p.z + Math.cos(r) * 10).toFixed(1) + ' {Tags:["zzbeta_tir"],PersistenceRequired:1b}') }, { w: 50 }),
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
  S('sv bruit', () => {}, { w: 500, mesure: true, fin: () => { zSp(q => { var l = []; q.level.getEntities().forEach(e => { if (e.tags.contains('zzbeta_tir') && e.isAlive()) l.push(('' + e.getType()) + ' a ' + Math.round(e.distanceTo(q)) + ' blocs') }); zLog('BRUIT : les infectes poses a 40 et 46 blocs sont maintenant : ' + (l.join(' ; ') || 'tous morts')) }); zCompterInfectes('30 s apres les tirs (attires par le bruit ?)'); zFilmFin(); zCmd('kill @e[tag=zzbeta_tir]') } }),
  // dormir : la nuit, un lit pose dehors puis dans la case du hameau
  { ph: 'dormir' },
  S('sv nuit', () => { zCmd('effect clear @s'); zCmd('clear @s'); zCmd('tp @s 2408.5 66 -2759.5 0 0'); zCmd('time set 14000') }, { w: 160 }),
  S('sv lit', () => { zFilm('33_dormir', 40); zCmd('setblock 2407 66 -2759 minecraft:red_bed[facing=south,part=foot]'); zCmd('setblock 2407 66 -2758 minecraft:red_bed[facing=south,part=head]') }, { w: 40, shot: '37_lit_pose' }),
  S('sv dormir', () => { try { var BH = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), V3 = Java.loadClass('net.minecraft.world.phys.Vec3'), BP = Java.loadClass('net.minecraft.core.BlockPos'), DI = Java.loadClass('net.minecraft.core.Direction'); var r = Client.gameMode.useItemOn(Client.player, ZH.MAIN_HAND, new BH(new V3(2407.5, 66.56, -2757.5), DI.UP, new BP(2407, 66, -2758), false)); zLog('clic sur le lit -> ' + r) } catch (x) { zLog('ERREUR dormir ' + x) } }, { w: 200, shot: '38_dormir', fin: () => { zSp(q => zLog('dormir : endormi=' + q.isSleeping() + ' heure=' + (q.level.getDayTime() % 24000))); zFilmFin() } }),
  S('sv reveil', () => {}, { w: 200, fin: () => zSp(q => zLog('apres 10 s : endormi=' + q.isSleeping() + ' heure=' + (q.level.getDayTime() % 24000))) }),
  S('sv lit retire', () => { zCmd('setblock 2407 66 -2758 minecraft:air'); zCmd('setblock 2407 66 -2759 minecraft:air'); zCmd('kill @e[type=item,distance=..6]') }, { w: 20 }),
  { ph: 'conteneur' },
  // essai fonctionnel des conteneurs Create Deco avec le correctif (pose, fusion, voisin pose apres l'endormissement, casse, inventaire)
  S('ct depart', () => { zCmd('gamemode creative @s'); zCmd('tp @s 2411 120 -2752 0 60'); zCmd('fill 2408 110 -2748 2416 110 -2740 minecraft:stone'); zCmd('fill 2408 111 -2748 2416 116 -2740 minecraft:air') }, { w: 60 }),
  S('ct pose 2', () => { zCmd('setblock 2410 111 -2745 createdeco:blue_shipping_container'); zCmd('setblock 2411 111 -2745 createdeco:blue_shipping_container') }, { w: 30 }),
  S('ct etat A (2 poses, 1,5 s)', () => zEtatConteneur('A', [[2410, 111, -2745], [2411, 111, -2745]]), { w: 100 }),
  S('ct etat B (endormis, 6,5 s)', () => zEtatConteneur('B', [[2410, 111, -2745], [2411, 111, -2745]]), { w: 20 }),
  S('ct pose voisin', () => zCmd('setblock 2412 111 -2745 createdeco:blue_shipping_container'), { w: 60 }),
  S('ct etat C (3e pose apres endormissement)', () => zEtatConteneur('C', [[2410, 111, -2745], [2411, 111, -2745], [2412, 111, -2745]]), { w: 20 }),
  S('ct objet', () => { zCmd('item replace block 2410 111 -2745 container.0 with minecraft:diamond 5') }, { w: 20 }),
  S('ct etat D (objet range)', () => zEtatConteneur('D', [[2410, 111, -2745], [2412, 111, -2745]]), { w: 120 }),
  S('ct casse milieu', () => zCmd('setblock 2411 111 -2745 minecraft:air'), { w: 60 }),
  S('ct etat E (milieu casse)', () => zEtatConteneur('E', [[2410, 111, -2745], [2412, 111, -2745]]), { w: 20 }),
  S('ct nettoyage', () => { zCmd('fill 2408 110 -2748 2416 116 -2740 minecraft:air'); zCmd('kill @e[type=item,distance=..30]'); zCmd('gamemode survival @s'); zCmd('tp @s 2411 67 -2752') }, { w: 40 }),
  { ph: 'be' },
  S('be Longoni', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('tp @s 2420 75 -3000 0 0') }, { w: 400 }),
  S('be compte Longoni', () => zCompterBE('Longoni'), { w: 60 }),
  S('be Mamoudzou', () => zCmd('tp @s 2920 80 -890 90 0'), { w: 400 }),
  S('be compte Mamoudzou', () => zCompterBE('Mamoudzou'), { w: 60 }),
  S('be hameau', () => zCmd('tp @s 2411 67 -2752 180 0'), { w: 400 }),
  S('be compte hameau', () => zCompterBE('hameau'), { w: 60 }),
  { ph: 'longoni' },
  S('remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('apres remise a neuf', () => zCmd('kill @e[type=item,distance=..6]'), { w: 60 }),
  S('lg arrivee', () => { zCam(1); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2420 75 -3000 0 0') }, { w: 500, mesure: true }),
  S('lg comptage', () => {
    var c = {}, n = 0; Client.level.entitiesForRendering().forEach(e => { var ty = ('' + e.getType()).replace(/^entity\./, ''); c[ty] = (c[ty] || 0) + 1; n++ })
    var l = Object.keys(c).sort((x, y) => c[y] - c[x]).slice(0, 12).map(k => k + '=' + c[k])
    zLog('LONGONI entites cote client : ' + n + ' (' + l.join(', ') + ')')
    zSp(p => { var s = p.server; zLog('LONGONI serveur : tick moyen ' + (s.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms, joueurs ' + s.getPlayerCount()) })
    zLog('JFR longoni 40')
  }, { w: 900, mesure: true }),
  S('lg regard sol', () => zCmd('tp @s ~ ~ ~ 0 90'), { w: 300, mesure: true }),
  S('lg regard ciel', () => zCmd('tp @s ~ ~ ~ 0 -90'), { w: 300, mesure: true }),
  S('lg sans shader', () => { zCmd('tp @s ~ ~ ~ 0 0'); try { Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().setShadersEnabledAndApply(false) } catch (e) { zLog('ERREUR iris ' + e) } }, { w: 400, mesure: true }),
  S('lg shader remis', () => { try { Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance().getConfig().setShadersEnabledAndApply(true) } catch (e) { zLog('ERREUR iris ' + e) } }, { w: 300 }),
  S('lg hameau temoin', () => zCmd('tp @s 2411 67 -2752 180 0'), { w: 400, mesure: true }),
  S('lg hameau jfr', () => zLog('JFR hameau 30'), { w: 700, mesure: true }),
  S('lg hameau comptage', () => { var n = 0; Client.level.entitiesForRendering().forEach(e => { n++ }); zLog('HAMEAU entites cote client : ' + n); zSp(p => zLog('HAMEAU serveur : tick moyen ' + (p.server.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms')) }, { w: 20 }),
  { ph: 'perf' },
  // 6. performances aux endroits charges
  S('remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('apres remise a neuf', () => zCmd('kill @e[type=item,distance=..6]'), { w: 60 }),
  S('perf hameau', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tp @s 2411 67 -2752 180 0') }, { w: 600, mesure: true, shot: '30_perf_hameau' }),
  S('perf Longoni', () => zCmd('tp @s 2420 75 -3000 0 0'), { w: 700, mesure: true, shot: '31_perf_longoni' }),
  S('perf Mamoudzou', () => zCmd('tp @s 2920 80 -890 90 0'), { w: 800, mesure: true, shot: '32_perf_mamoudzou' }),
  S('vol Mamoudzou', () => { zCmd('gamemode creative @s'); Client.player.getAbilities().flying = true; zFilm('17_vol_mamoudzou', 40); zKey('keyUp', true); zKey('keySprint', true) }, { w: 600, mesure: true, fin: () => { zToutLacher(); zFilmFin() } }),
  S('perf Coconi', () => { zCmd('gamemode survival @s'); zCmd('tp @s -990 75 -930 0 0') }, { w: 700, mesure: true, shot: '33_perf_coconi' }),
  S('fin', () => { zCmd('zzbeta forces'); zLog('RESUME ' + ZC.resume.length + ' mesures, ' + ZC.nbDialogues + ' dialogues ouverts, duree ' + Math.round((Date.now() - ZC.debutTest) / 60000) + ' min'); zLog('FIN'); ZC.fini = true }, { w: 40 })
])

var zPh = 'arrivee', ETAPES_F = []
ETAPES.forEach(e => { if (e.ph) { zPh = e.ph; return } if (typeof BETA_PHASES == 'undefined' || BETA_PHASES.indexOf(zPh) >= 0 || e.n == 'fin') ETAPES_F.push(e) })
ETAPES = ETAPES_F
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (ZC.fini || !Client.player || !Client.level || !zSrv()) return
  if (Date.now() - ZC.coeurT > 10000) { ZC.coeurT = Date.now(); zLog('coeur etape ' + (ZC.i >= 0 && ETAPES[ZC.i] ? ETAPES[ZC.i].n : 'attente') + ' ' + zPos() + ' memoire ' + zMem() + ' i/s ' + Client.getFps()) }
  try { zGererEcran() } catch (x) { zLog('ERREUR ecran ' + x) }
  if (ZC.i < 0) {
    ZC.pret++
    if (ZC.pret < 60) return
    if (ZC.pret < 900 && (!Client.player.isAlive() || Client.screen != null)) return
    Client.options.pauseOnLostFocus = false
    ZC.i = 0; ZC.t = 0; ZC.frames = []
  }
  var e = ETAPES[ZC.i]
  if (!e) { ZC.fini = true; zLog('FIN'); return }
  try {
    if (ZC.t == 0) { zLog('etape ' + ZC.i + ' ' + e.n); ZC.frames = []; e.a() }
    ZC.t++
    var fini = ZC.t >= e.w && (!e.until || e.until())
    if (!fini && e.max && ZC.t >= e.max) { zLog('DELAI DEPASSE etape ' + e.n + ' (' + Math.round(e.max / 20) + ' s)'); zShot('delai_' + ZC.i); fini = true }
    if (!fini) return
    if (e.shot) zShot(e.shot)
    if (e.mesure) zStats(e.n)
    if (e.fin) e.fin()
  } catch (x) { zLog('ERREUR etape ' + e.n + ' : ' + x) ; zToutLacher() }
  ZC.i++; ZC.t = 0
})

// secours : si le jeu reste a l'ecran titre (relance sans --world), on ouvre le monde de test
var ZT = { n: 0, fait: false }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  if (ZT.fait || Client.level) return
  var sc = Client.screen
  if (sc && ('' + sc).indexOf('TitleScreen') >= 0) {
    ZT.n++
    if (ZT.n == 300) { ZT.fait = true; console.info('[BETAINFO] ecran titre sans monde depuis 15 s : ouverture de beta-test'); try { Client.createWorldOpenFlows().openWorld('beta-test', () => {}) } catch (x) { console.info('[BETAINFO] ERREUR ouverture monde ' + x) } }
  }
})
