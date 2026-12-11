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
function zCmd(c) { var s = zSrv(); if (!s) { try { if (Client.player) { Client.player.connection.sendCommand(('' + c).replace(/^\//, '')) } } catch (e) { zLog('ERREUR commande multi ' + c + ' : ' + e) } return } s.execute(() => { try { var sp = s.getPlayerList().getPlayers().get(0); s.getCommands().performPrefixedCommand(sp.createCommandSourceStack().withPermission(4).withSuppressedOutput(), c) } catch (e) { zLog('ERREUR commande ' + c + ' : ' + e) } }) }
function zSp(f) { var s = zSrv(); if (!s) { if (!ZC.spMulti) { ZC.spMulti = true; zLog('zSp sans effet en multijoueur (verifs serveur par /zzqc)') } return } s.execute(() => { try { f(s.getPlayerList().getPlayers().get(0)) } catch (e) { zLog('ERREUR serveur ' + e) } }) }
function zShot(id) { zLog('IMAGE ' + ('' + id).replace(/[^A-Za-z0-9_-]/g, '')) }
function zCam(n) { var C = Java.loadClass('net.minecraft.client.CameraType'); Client.options.setCameraType(n == 3 ? C.THIRD_PERSON_FRONT : n == 2 ? C.THIRD_PERSON_BACK : C.FIRST_PERSON) }
function zKey(k, on) { try { Client.options[k].setDown(on) } catch (e) {} }
function zToutLacher() { ['keyUp', 'keyDown', 'keyLeft', 'keyRight', 'keyJump', 'keySprint', 'keyShift', 'keyUse'].forEach(k => zKey(k, false)) }
function zMem() { try { var M = Java.loadClass('java.lang.management.ManagementFactory').getMemoryMXBean().getHeapMemoryUsage(); return Math.round(M.getUsed() / 1048576) + '/' + Math.round(M.getMax() / 1048576) + ' Mo' } catch (e) { return '?' } }
function zPos() { var p = Client.player; return p ? Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) : '?' }
function zRes() { return ZC.res }
function zLireRes() { ZC.res = null; zSp(p => { var s = '' + p.persistentData.getString('zzbeta_r'); try { ZC.res = JSON.parse(s) } catch (e) { ZC.res = { erreur: 'lecture ' + s } } }) }

// --- mesures d'images : temps entre deux images rendues
NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', e => {
  var n = Date.now()
  if (ZC.fprec > 0 && ZC.frames.length < 30000) ZC.frames.push(n - ZC.fprec)
  if (ZC.fprec > 0 && n - ZC.fprec > 1000 && ZC.i >= 0) console.info('[BETA] GEL image de ' + (n - ZC.fprec) + ' ms pendant ' + (ETAPES[ZC.i] ? ETAPES[ZC.i].n : '?'))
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
    if (ZC.mortLaisser) return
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
  if (/TitleScreen|PauseScreen/.test(nom) && Client.level && !ZC.paGarder) { Client.setScreen(null); return }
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

// --- marche longue avec contournement : quand on bute, on part de cote quelques secondes puis on reprend le cap (aucune teleportation)
function zErrer(x, z, nom, maxS) {
  return S('trajet ' + nom, () => { var p = Client.player; ZC.marche = { depuis: Date.now(), dern: [p.x, p.z], bloqueDepuis: Date.now(), detour: 0, cote: 1, nDetours: 0, tStat: Date.now(), d0: 0, tProg: Date.now(), dProg: 1e9, parcouru: 0, prec: [p.x, p.z] }; zKey('keyUp', true); zKey('keySprint', true) },
    { w: 10, max: (maxS || 360) * 20, until: () => {
      var p = Client.player; if (!p) return false
      var m = ZC.marche, now = Date.now(), dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz), cap = -Math.atan2(dx, dz) * 180 / Math.PI
      m.parcouru += Math.sqrt((p.x - m.prec[0]) * (p.x - m.prec[0]) + (p.z - m.prec[1]) * (p.z - m.prec[1])); m.prec = [p.x, p.z]
      if (Math.abs(m.dern[0] - p.x) + Math.abs(m.dern[1] - p.z) > 0.6) { m.dern = [p.x, p.z]; m.bloqueDepuis = now }
      if (now < m.detour) { p.setYRot(cap + 100 * m.cote); zKey('keyJump', true) }
      else {
        p.setYRot(cap); p.setXRot(5)
        zKey('keyJump', now - m.bloqueDepuis > 500 || p.isInWater())
        if (now - m.bloqueDepuis > 2500) { m.nDetours++; m.cote = -m.cote; m.detour = now + 2500 + 1500 * (m.nDetours % 4); m.bloqueDepuis = now }
      }
      if (d < m.dProg - 8) { m.dProg = d; m.tProg = now }
      if (now - m.tStat > 60000) { m.tStat = now; zStats('trajet ' + nom + ' (reste ' + Math.round(d) + ' blocs, ' + zPos() + ')') }
      if (d < 6) { zLog('arrive ' + nom + ' en ' + Math.round((now - m.depuis) / 1000) + ' s, ' + Math.round(m.parcouru) + ' blocs marches, ' + m.nDetours + ' contournements'); return true }
      if (now - m.tProg > 90000) { zLog('TRAJET ABANDONNE ' + nom + ' a ' + zPos() + ' : aucun progres depuis 90 s (reste ' + Math.round(d) + ' blocs, ' + m.nDetours + ' contournements)'); zShot('abandon_' + nom.replace(/\W/g, '')); return true }
      return false
    }, fin: () => { zToutLacher(); zStats('fin du trajet ' + nom) } })
}
var ZL_ROUTE = [[2462,-3019,66],[2464,-3022,66],[2473,-3020,66],[2475,-3020,66],[2480,-3020,66],[2480,-3030,66],[2475,-3030,66],[2470,-3031,66],[2464,-3031,66],[2453,-3029,66],[2455,-3038,66],[2450,-3040,66],[2445,-3037,67],[2440,-3041,67],[2440,-3050,67],[2430,-3049,67],[2428,-3054,68],[2428,-3055,68],[2424,-3055,68],[2420,-3053,68],[2420,-3063,68],[2420,-3065,68],[2426,-3065,68],[2433,-3063,68],[2435,-3065,68],[2440,-3065,68],[2440,-3060,68],[2442,-3053,68],[2437,-3054,68],[2430,-3060,68],[2420,-3050,67],[2418,-3060,67],[2420,-3070,67],[2430,-3070,67],[2440,-3070,67],[2450,-3070,66],[2451,-3063,66],[2450,-3060,66],[2450,-3050,66],[2451,-3048,66],[2460,-3042,66],[2470,-3042,66],[2479,-3040,66],[2474,-3036,66],[2475,-3050,66],[2470,-3050,68],[2470,-3048,66],[2473,-3045,66],[2463,-3045,66],[2460,-3050,67],[2458,-3054,66],[2468,-3054,66],[2480,-3050,66],[2480,-3060,66],[2475,-3063,66],[2475,-3065,66],[2470,-3067,67],[2460,-3069,66],[2480,-3070,66],[2480,-3080,66],[2474,-3081,66],[2470,-3080,66],[2470,-3085,66],[2476,-3085,66],[2475,-3090,65],[2480,-3092,64],[2490,-3091,63],[2490,-3100,64],[2490,-3110,64],[2483,-3109,64],[2480,-3110,65],[2470,-3110,66],[2460,-3110,67],[2457,-3114,66],[2452,-3108,66],[2450,-3110,66],[2440,-3110,68],[2440,-3100,68],[2440,-3090,67],[2440,-3080,67],[2445,-3078,65],[2450,-3080,66],[2450,-3090,64],[2455,-3092,65],[2460,-3089,64],[2469,-3090,66],[2470,-3100,66],[2479,-3100,65],[2480,-3120,65],[2489,-3121,64],[2490,-3120,64],[2490,-3130,64],[2490,-3140,64],[2480,-3140,63],[2470,-3140,64],[2468,-3140,64],[2460,-3140,66],[2450,-3140,65],[2442,-3140,66],[2440,-3140,67],[2440,-3133,67],[2430,-3130,68],[2420,-3130,68],[2420,-3122,68],[2410,-3122,68],[2410,-3130,69],[2400,-3130,67],[2400,-3122,68],[2390,-3120,68],[2391,-3110,68],[2388,-3108,68],[2380,-3107,68],[2380,-3103,68],[2370,-3103,68],[2370,-3110,68],[2362,-3110,69],[2357,-3108,68],[2360,-3103,68],[2351,-3104,68],[2350,-3110,68],[2350,-3121,69],[2350,-3130,69],[2340,-3130,69],[2330,-3130,68],[2320,-3130,69],[2320,-3140,67],[2330,-3140,68],[2340,-3140,68],[2350,-3140,68],[2360,-3140,68],[2360,-3130,68],[2360,-3120,69],[2370,-3120,68],[2378,-3120,68],[2380,-3130,68],[2370,-3130,68],[2370,-3140,68],[2380,-3140,68],[2390,-3140,68],[2390,-3130,68],[2400,-3140,68],[2410,-3140,67],[2420,-3140,67],[2430,-3140,68],[2429,-3121,68],[2440,-3120,68],[2450,-3123,66],[2450,-3130,67],[2460,-3130,66],[2460,-3123,66],[2470,-3123,66],[2470,-3130,66],[2478,-3130,64],[2500,-3130,64],[2500,-3122,64],[2510,-3122,64],[2509,-3130,64],[2510,-3140,64],[2505,-3140,64],[2500,-3140,64],[2520,-3138,65],[2520,-3132,64],[2520,-3122,64],[2524,-3119,64],[2529,-3120,64],[2530,-3120,64],[2532,-3117,64],[2532,-3112,64],[2537,-3112,64],[2540,-3110,64],[2545,-3112,64],[2550,-3112,64],[2550,-3110,64],[2553,-3112,64],[2558,-3112,64],[2559,-3112,64],[2560,-3110,64],[2564,-3113,65],[2571,-3112,64],[2571,-3118,64],[2571,-3120,64],[2571,-3127,64],[2569,-3131,64],[2568,-3134,64],[2564,-3131,64],[2559,-3131,64],[2557,-3131,64],[2560,-3130,65],[2560,-3124,65],[2560,-3120,65],[2550,-3120,65],[2549,-3118,65],[2541,-3118,65],[2540,-3120,65],[2536,-3119,65],[2537,-3124,65],[2532,-3125,64],[2533,-3130,65],[2533,-3131,64],[2531,-3132,64],[2541,-3131,64],[2540,-3130,65],[2545,-3125,65],[2553,-3124,65],[2550,-3130,65],[2549,-3131,64],[2547,-3108,64],[2550,-3102,64],[2560,-3102,64],[2570,-3100,64],[2570,-3090,64],[2560,-3090,64],[2550,-3090,64],[2540,-3090,64],[2530,-3090,63],[2520,-3090,63],[2520,-3100,64],[2520,-3110,64],[2515,-3108,64],[2512,-3105,64],[2510,-3101,64],[2510,-3110,64],[2500,-3110,63],[2500,-3100,64],[2503,-3097,64],[2500,-3088,66],[2510,-3088,66],[2510,-3082,66],[2520,-3082,66],[2533,-3080,66],[2540,-3080,66],[2540,-3070,66],[2548,-3070,66],[2548,-3080,66],[2549,-3060,65],[2540,-3060,66],[2540,-3050,66],[2548,-3050,66],[2548,-3040,66],[2547,-3040,66],[2540,-3040,66],[2533,-3040,66],[2530,-3029,66],[2530,-3026,66],[2533,-3020,66],[2540,-3020,66],[2549,-3020,65],[2548,-3030,66],[2538,-3030,66],[2540,-3010,66],[2539,-3006,66],[2540,-3000,66],[2540,-2990,66],[2548,-2990,66],[2548,-3000,66],[2548,-3010,66],[2530,-3009,66],[2520,-3010,66],[2510,-3010,66],[2510,-3020,66],[2510,-3029,66],[2500,-3029,66],[2520,-3029,66],[2520,-3020,66],[2500,-3018,66],[2500,-3009,66],[2520,-3010,66],[2533,-3001,65],[2530,-2989,66],[2530,-2985,66],[2533,-2980,66],[2540,-2980,66],[2549,-2980,65],[2548,-2970,66],[2540,-2970,66],[2530,-2969,66],[2520,-2969,66],[2510,-2969,66],[2507,-2962,66],[2500,-2969,66],[2520,-2969,66],[2533,-2980,66],[2520,-2989,66],[2510,-2989,66],[2500,-2989,66],[2530,-2989,66],[2539,-3006,66],[2538,-3030,66],[2530,-3050,66],[2530,-3060,66],[2521,-3060,66],[2520,-3069,66],[2510,-3069,66],[2500,-3069,66],[2496,-3061,66],[2490,-3060,66],[2490,-3070,66],[2490,-3080,66],[2470,-3071,66],[2460,-3071,66],[2460,-3080,66],[2450,-3100,66],[2459,-3100,66],[2450,-3090,64],[2429,-3087,68],[2430,-3080,68],[2422,-3078,68],[2420,-3080,68],[2420,-3086,68],[2410,-3086,68],[2409,-3080,68],[2400,-3080,68],[2399,-3078,68],[2400,-3087,68],[2390,-3090,68],[2390,-3080,68],[2380,-3080,68],[2376,-3078,68],[2370,-3080,68],[2370,-3088,69],[2360,-3088,68],[2360,-3080,68],[2353,-3078,68],[2350,-3080,68],[2340,-3080,68],[2336,-3086,68],[2336,-3090,71],[2330,-3087,68],[2330,-3080,68],[2330,-3078,68],[2320,-3080,68],[2320,-3090,68],[2320,-3100,68],[2320,-3104,68],[2320,-3108,68],[2325,-3108,68],[2330,-3110,70],[2337,-3110,68],[2340,-3103,68],[2330,-3102,71],[2330,-3120,69],[2320,-3120,68],[2340,-3120,69],[2350,-3121,69],[2352,-3100,68],[2352,-3089,68],[2356,-3101,69],[2364,-3097,69],[2380,-3088,68],[2376,-3099,69],[2380,-3088,68],[2380,-3070,66],[2370,-3070,66],[2360,-3071,66],[2350,-3060,68],[2340,-3060,68],[2334,-3060,68],[2330,-3050,68],[2340,-3050,68],[2350,-3050,68],[2360,-3049,66],[2370,-3049,66],[2380,-3050,66],[2381,-3060,66],[2390,-3070,70],[2400,-3070,70],[2410,-3070,70],[2412,-3060,67],[2410,-3050,67],[2410,-3040,67],[2410,-3030,65],[2410,-3024,65],[2400,-3024,65],[2400,-3030,65],[2399,-3037,65],[2400,-3040,66],[2390,-3040,67],[2384,-3040,66],[2380,-3040,66],[2376,-3037,66],[2368,-3037,66],[2370,-3040,66],[2360,-3040,66],[2353,-3037,66],[2352,-3034,66],[2351,-3033,66],[2351,-3030,65],[2360,-3030,66],[2370,-3030,66],[2379,-3030,66],[2380,-3020,66],[2380,-3010,66],[2379,-3002,66],[2382,-3001,66],[2390,-3000,65],[2389,-2996,66],[2390,-2990,66],[2380,-2990,66],[2370,-2990,67],[2363,-2990,67],[2360,-2990,67],[2350,-2990,67],[2340,-2990,66],[2330,-2990,65],[2325,-2990,65],[2318,-2990,66],[2320,-3000,65],[2323,-3001,65],[2330,-3000,65],[2340,-3000,65],[2340,-3009,65],[2337,-3011,65],[2330,-3010,65],[2330,-3020,65],[2330,-3030,65],[2330,-3037,65],[2330,-3040,67],[2340,-3040,66],[2340,-3030,65],[2340,-3020,65],[2349,-3020,65],[2350,-3010,65],[2360,-3008,66],[2360,-3002,66],[2350,-3000,67],[2370,-3000,66],[2370,-3008,66],[2390,-3010,65],[2400,-3010,66],[2410,-3010,66],[2420,-3010,67],[2420,-3020,67],[2430,-3020,67],[2440,-3020,67],[2450,-3020,66],[2450,-3030,66],[2439,-3030,67],[2430,-3030,67],[2420,-3030,67],[2415,-3034,67],[2422,-3037,67],[2420,-3040,67],[2430,-3040,67],[2420,-3040,67],[2400,-3050,68],[2390,-3050,67],[2387,-3060,67],[2400,-3060,68],[2400,-3050,68],[2390,-3030,65],[2390,-3024,65],[2380,-3020,66],[2360,-3020,67],[2367,-3015,67],[2370,-3020,68],[2377,-3018,67],[2377,-3023,67],[2370,-3020,68],[2375,-3010,67],[2367,-3015,67],[2360,-3030,66],[2350,-3040,67],[2351,-3033,66],[2323,-3032,65],[2319,-3030,65],[2319,-3020,65],[2319,-3010,65],[2319,-3020,65],[2320,-3040,67],[2320,-3050,68],[2319,-3060,68],[2319,-3070,68],[2330,-3071,68],[2340,-3071,68],[2350,-3071,68],[2330,-3071,68],[2330,-3078,68],[2350,-3080,68],[2380,-3080,68],[2390,-3100,68],[2390,-3090,68],[2400,-3100,69],[2400,-3110,69],[2400,-3087,68],[2410,-3100,70],[2420,-3100,69],[2419,-3109,69],[2420,-3110,70],[2410,-3110,70],[2419,-3109,69],[2420,-3086,68],[2430,-3100,69],[2430,-3110,69],[2430,-3100,69],[2430,-3080,68],[2450,-3070,66],[2460,-3058,66],[2470,-3058,66],[2490,-3050,66],[2490,-3040,66],[2490,-3030,66],[2490,-3020,66],[2490,-3010,66],[2480,-3010,66],[2475,-3005,66],[2471,-3007,66],[2470,-3000,66],[2460,-3000,66],[2463,-3004,66],[2450,-3000,66],[2450,-3010,66],[2442,-3010,67],[2440,-3002,67],[2438,-2995,67],[2440,-2990,67],[2430,-2990,67],[2420,-2990,67],[2422,-2995,67],[2420,-3000,67],[2410,-3000,65],[2406,-2995,66],[2402,-2990,66],[2400,-2990,66],[2404,-2984,66],[2400,-2980,66],[2400,-2970,66],[2410,-2970,66],[2420,-2970,66],[2430,-2970,66],[2440,-2970,66],[2440,-2980,67],[2435,-2984,67],[2430,-2980,66],[2420,-2980,66],[2410,-2979,66],[2410,-2990,66],[2398,-3000,65],[2388,-2980,66],[2380,-2980,66],[2370,-2980,67],[2360,-2980,67],[2350,-2980,68],[2340,-2980,67],[2330,-2980,67],[2330,-2970,67],[2320,-2970,66],[2320,-2980,66],[2340,-2970,67],[2350,-2970,68],[2360,-2970,68],[2370,-2970,66],[2380,-2970,66],[2387,-2970,67],[2400,-2970,66],[2420,-2970,66],[2450,-2970,66],[2451,-2977,66],[2450,-2980,66],[2450,-2990,66],[2460,-2980,66],[2466,-2980,66],[2470,-2980,66],[2471,-2976,67],[2475,-2975,66],[2479,-2976,66],[2480,-2980,67],[2480,-2990,66],[2474,-2991,66],[2473,-2994,66],[2471,-2994,67],[2470,-2995,66],[2470,-2990,66],[2460,-2990,66],[2457,-2986,66],[2454,-2995,66],[2453,-2995,66],[2463,-2994,66],[2463,-2971,66],[2460,-2970,66],[2456,-2966,66],[2470,-2966,66],[2470,-2970,68],[2476,-2962,66],[2482,-2966,66],[2480,-2970,66],[2490,-2970,66],[2493,-2965,66],[2494,-2975,66],[2490,-2980,66],[2490,-2984,66],[2490,-2990,66],[2490,-3000,66],[2496,-3000,66],[2480,-3000,66],[2473,-3009,66],[2470,-3013,66],[2460,-3010,66],[2453,-3010,66],[2450,-3020,66],[2460,-3024,66],[2460,-3027,66],[2470,-3027,66],[2470,-3024,66],[2460,-3024,66],[2450,-3010,66],[2430,-3000,67],[2440,-2980,67],[2445,-2962,66],[2450,-2970,66],[2460,-2980,66],[2470,-2970,68],[2480,-2950,66],[2470,-2950,66],[2470,-2940,66],[2470,-2930,66],[2470,-2920,66],[2460,-2920,66],[2450,-2920,66],[2440,-2920,66],[2430,-2920,66],[2428,-2919,66],[2422,-2919,66],[2420,-2920,66],[2414,-2919,66],[2410,-2920,66],[2412,-2926,66],[2410,-2930,66],[2400,-2930,66],[2390,-2930,66],[2380,-2930,66],[2370,-2930,66],[2360,-2930,66],[2350,-2930,67],[2340,-2930,67],[2330,-2930,66],[2320,-2930,65],[2320,-2940,65],[2320,-2950,66],[2330,-2950,67],[2330,-2960,67],[2340,-2960,67],[2340,-2950,67],[2340,-2940,67],[2330,-2940,66],[2330,-2920,66],[2330,-2910,66],[2320,-2910,65],[2320,-2920,65],[2310,-2920,65],[2300,-2920,65],[2290,-2920,65],[2290,-2930,65],[2290,-2940,65],[2290,-2950,65],[2300,-2950,65],[2310,-2950,66],[2310,-2960,66],[2301,-2960,65],[2300,-2971,65],[2300,-2980,65],[2290,-2980,65],[2290,-2971,65],[2287,-2960,65],[2290,-2950,65],[2301,-2940,65],[2310,-2940,65],[2310,-2930,65],[2300,-2930,65],[2300,-2907,66],[2300,-2900,66],[2310,-2900,65],[2310,-2890,66],[2310,-2880,66],[2320,-2880,66],[2320,-2890,66],[2330,-2890,67],[2330,-2900,66],[2320,-2899,66],[2309,-2910,65],[2290,-2910,66],[2290,-2900,66],[2290,-2890,66],[2300,-2890,66],[2300,-2880,66],[2293,-2880,66],[2290,-2870,66],[2300,-2870,66],[2310,-2870,66],[2320,-2870,66],[2330,-2870,66],[2330,-2880,67],[2340,-2880,66],[2340,-2890,67],[2350,-2890,67],[2351,-2884,66],[2360,-2882,66],[2360,-2890,67],[2370,-2890,66],[2370,-2900,66],[2370,-2910,66],[2370,-2920,66],[2360,-2920,67],[2360,-2912,67],[2350,-2910,67],[2340,-2910,69],[2340,-2920,67],[2350,-2920,67],[2350,-2940,66],[2359,-2940,66],[2360,-2950,66],[2350,-2950,67],[2350,-2960,67],[2360,-2960,66],[2370,-2960,65],[2370,-2950,66],[2370,-2940,66],[2380,-2940,66],[2380,-2950,66],[2380,-2960,65],[2390,-2960,66],[2390,-2950,66],[2390,-2940,66],[2400,-2940,67],[2400,-2950,66],[2400,-2959,66],[2406,-2960,66],[2410,-2948,66],[2410,-2940,66],[2420,-2941,66],[2420,-2948,66],[2430,-2948,66],[2430,-2940,66],[2430,-2930,66],[2428,-2925,66],[2418,-2925,66],[2420,-2930,66],[2440,-2930,66],[2440,-2940,66],[2440,-2950,66],[2450,-2950,66],[2450,-2940,66],[2450,-2930,66],[2450,-2910,68],[2440,-2910,66],[2430,-2910,68],[2420,-2910,66],[2410,-2910,69],[2400,-2910,67],[2390,-2910,66],[2380,-2910,66],[2380,-2920,66],[2390,-2920,66],[2399,-2920,68],[2400,-2900,66],[2410,-2900,66],[2410,-2890,67],[2400,-2890,66],[2390,-2890,66],[2380,-2890,66],[2384,-2896,66],[2380,-2900,66],[2390,-2900,67],[2380,-2880,66],[2370,-2880,65],[2370,-2870,66],[2380,-2870,66],[2380,-2860,66],[2389,-2860,66],[2390,-2870,66],[2400,-2870,66],[2400,-2860,66],[2400,-2850,66],[2400,-2840,66],[2390,-2840,66],[2380,-2840,66],[2370,-2840,66],[2360,-2840,66],[2350,-2840,66],[2340,-2840,66],[2330,-2840,66],[2320,-2840,66],[2320,-2830,66],[2320,-2820,65],[2312,-2820,65],[2312,-2810,65],[2320,-2811,65],[2320,-2800,66],[2312,-2800,65],[2309,-2793,67],[2301,-2794,69],[2300,-2797,66],[2290,-2800,65],[2290,-2810,65],[2290,-2820,65],[2290,-2830,66],[2290,-2838,66],[2290,-2850,66],[2300,-2850,66],[2310,-2850,66],[2320,-2850,66],[2320,-2858,66],[2330,-2860,66],[2330,-2850,66],[2340,-2850,66],[2340,-2860,66],[2340,-2870,66],[2349,-2867,66],[2360,-2870,66],[2358,-2860,66],[2360,-2850,66],[2350,-2850,66],[2350,-2856,72]]
// --- tournee a pied dans les rues : on suit les points du reseau de marche de la ville, sans teleportation
function zTour(nom, maxMin) {
  return S('tournee ' + nom, () => { var p = Client.player; ZC.tour = { i: 0, depuis: Date.now(), tStat: Date.now(), tPoint: Date.now(), dern: [p.x, p.z], bloque: Date.now(), sautes: 0, suite: 0, parcouru: 0, prec: [p.x, p.z] }; zKey('keyUp', true); zKey('keySprint', false) },
    { w: 10, max: (maxMin + 2) * 1200, until: () => {
      var p = Client.player; if (!p) return false
      var m = ZC.tour, now = Date.now(), c = ZL_ROUTE[m.i]
      if (!c) { zLog('TOURNEE ' + nom + ' terminee : ' + Math.round(m.parcouru) + ' blocs marches en ' + Math.round((now - m.depuis) / 60000) + ' min, ' + m.sautes + ' points sautes sur ' + ZL_ROUTE.length + ', ' + (m.portes || 0) + ' clics de porte, ' + (m.secours || 0) + ' remises de secours'); return true }
      var dx = c[0] + 0.5 - p.x, dz = c[1] + 0.5 - p.z, d = Math.sqrt(dx * dx + dz * dz)
      m.parcouru += Math.sqrt((p.x - m.prec[0]) * (p.x - m.prec[0]) + (p.z - m.prec[1]) * (p.z - m.prec[1])); m.prec = [p.x, p.z]
      p.setYRot(-Math.atan2(dx, dz) * 180 / Math.PI); p.setXRot(8)
      if (Math.abs(m.dern[0] - p.x) + Math.abs(m.dern[1] - p.z) > 0.5) { m.dern = [p.x, p.z]; m.bloque = now }
      zKey('keyJump', now - m.bloque > 400 || p.isInWater())
      // une porte fermee : le joueur l'ouvre d'un clic droit, regard a hauteur de poignee
      var bl = now - m.bloque
      if (bl > 900) { p.setXRot(bl % 1600 < 800 ? 0 : 35); var clic = bl % 800 < 100; if (clic && !m.clicPorte) { m.portes = (m.portes || 0) + 1 } m.clicPorte = clic; zKey('keyUse', clic) } else if (m.clicPorte) { m.clicPorte = false; zKey('keyUse', false) }
      if (d < 1.6) { m.i++; m.tPoint = now; m.suite = 0 }
      else if (now - m.tPoint > 25000 || now - m.bloque > 6000) { m.sautes++; m.suite++; if (m.sautes <= 12 || m.sautes % 20 == 0) zLog('TOURNEE point ' + m.i + ' (' + c[0] + ' ' + c[1] + ') non atteint depuis ' + zPos() + ', reste ' + d.toFixed(1) + ' blocs : point suivant'); m.i++; m.tPoint = now; m.bloque = now }
      if (now - m.tStat > 120000) { m.tStat = now; zStats('tournee ' + nom + ' minute ' + Math.round((now - m.depuis) / 60000) + ' (point ' + m.i + '/' + ZL_ROUTE.length + ', ' + Math.round(m.parcouru) + ' blocs, ' + zPos() + ')') }
      // enferme (porte que seul un habitant ouvre) : apres 3 points manques de suite, le robot est remis sur le point suivant du trajet
      if (m.suite >= 3 && ZL_ROUTE[m.i]) { var q = ZL_ROUTE[m.i]; m.secours = (m.secours || 0) + 1; zLog('TOURNEE secours ' + m.secours + ' : enferme a ' + zPos() + ', remis au point ' + m.i + ' (' + q[0] + ' ' + q[2] + ' ' + q[1] + ')'); if (m.secours <= 6) zShot('enferme_' + m.secours); zCmd('tp @s ' + (q[0] + 0.5) + ' ' + (q[2] + 1) + ' ' + (q[1] + 0.5)); m.suite = 0; m.i++; m.tPoint = now + 1500; m.bloque = now + 1500 }
      if (m.suite >= 25) { zLog('TOURNEE ' + nom + ' ARRETEE : 25 points de suite non atteints a ' + zPos()); zShot('tournee_bloquee'); return true }
      if (now - m.depuis > maxMin * 60000) { zLog('TOURNEE ' + nom + ' : duree atteinte (' + maxMin + ' min), ' + Math.round(m.parcouru) + ' blocs marches, point ' + m.i + '/' + ZL_ROUTE.length + ', ' + m.sautes + ' points sautes'); return true }
      return false
    }, fin: () => { zToutLacher(); zStats('fin de la tournee ' + nom) } })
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
    // une bande de Coupeurs restee d'un essai precedent empeche tout dialogue (« Quelque chose te traque ») : on la note et on l'enleve
    zSp(p => { var n = 0, tags = ''; p.level.getEntities().forEach(e => { if (e.tags.contains('atheria_coupeur') && !e.tags.contains('atheria_live') && e.distanceTo(p) < 150) { n++; tags = '' + e.tags; e.discard() } }); if (n) zLog('COUPEURS RESTANTS pres de ' + p.username + ' : ' + n + ' enleves, tags ' + tags + ', embuscade en cours ' + p.persistentData.getLong('atheria_coupeurs_fin')) })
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
  if (/^cd_/.test(nomCourt)) etapes.push(S('film ' + nomCourt, () => { if (ZC.parler) zFilm('dlg_' + nomCourt, 100) }, { w: 90 }))
  etapes.push(S('parle ' + nomCourt, () => {
    var r = ZC.parler; if (!r) return
    if (!/^cd_/.test(nomCourt) && /bakoutoubo|rayek|kayssi|hajar|eniy|enfant/.test(nomCourt)) zFilm('dlg_' + nomCourt, 100)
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
    if (ZC.filmTout || /bakoutoubo|rayek|kayssi|hajar|eniy|enfant/.test(nomCourt)) zFilmFin()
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
// conduite : etat des vehicules poses (moteur, roues, sieges, carburant) puis essai de roulage par les variables du vehicule
function zcInfo(v) {
  var J = ZC.jv || (ZC.jv = { S: Java.loadClass('minecrafttransportsimulator.entities.instances.PartSeat'), R: Java.loadClass('minecrafttransportsimulator.entities.instances.PartGroundDevice') })
  var o = { sieges: 0, roues: 0, moteurs: v.engines.size(), nom: '?', carbu: -1, fluide: '' }
  v.allParts.forEach(q => { if (q instanceof J.S) o.sieges++; if (q instanceof J.R) o.roues++ })
  try { o.nom = '' + v.definition.systemName } catch (e) {}
  if (o.nom == 'undefined' || o.nom == '?') { try { o.nom = ('' + v.cachedItem.getItemName()) } catch (e) {} }
  try { o.carbu = Math.round(v.fuelTank.getFluidLevel()); o.fluide = '' + v.fuelTank.getFluid(); o.max = v.fuelTank.getMaxLevel() } catch (e) {}
  o.complet = o.moteurs > 0 && o.roues >= 3 && o.sieges > 0
  return o
}
function zcReleve(nom) { zSp(p => {
  var l = zListeVehicules(p), n = 0, comp = 0, sm = 0, sr = 0, ss = 0, plein = 0, pres = []
  l.forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 300) return; n++; var o = zcInfo(v); if (o.complet) comp++; if (!o.moteurs) sm++; if (o.roues < 3) sr++; if (!o.sieges) ss++; if (o.carbu > 0) plein++; pres.push([d, o]) })
  pres.sort((a, b) => a[0] - b[0])
  zLog('CONDUITE releve ' + nom + ' : ' + n + ' vehicules a 300 blocs ; complets (moteur + 3 roues + siege) ' + comp + ' ; sans moteur ' + sm + ' ; moins de 3 roues ' + sr + ' ; sans siege ' + ss + ' ; avec du carburant ' + plein)
  zLog('CONDUITE proches ' + nom + ' : ' + pres.slice(0, 8).map(x => x[1].nom + ' a ' + Math.round(x[0]) + ' blocs (moteurs ' + x[1].moteurs + ', roues ' + x[1].roues + ', sieges ' + x[1].sieges + ', carburant ' + x[1].carbu + '/' + x[1].max + ' ' + x[1].fluide + ')').join(' ; '))
}) }
function zcChoisir(p) { var best = null, d = 300; zListeVehicules(p).forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, dd = Math.sqrt(dx * dx + dz * dz), o = zcInfo(v); if (dd < d && o.sieges >= 1 && o.nom.indexOf('br') < 0) { d = dd; best = v } }); return best }
// complete une epave comme le ferait un joueur qui a fabrique les pieces : un moteur et des roues dans les emplacements vides
function zcCompleter(p, v) {
  var PP = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), AIP = Java.loadClass('minecrafttransportsimulator.items.components.AItemPart'), WP = Java.loadClass('mcinterface1211.WrapperPlayer').getWrapperFor(p)
  var tous = PP.getAllPackItems(), defs = v.definition.parts, pref = ['engineamci4', 'wheelmedium', 'enginefordfe428'], poses = []
  for (var i = 0; i < defs.size(); i++) {
    if (v.partsInSlots.get(i) != null) continue
    var d = defs.get(i), types = '' + d.types
    if (!/engine|ground/.test(types)) continue
    var choix = null
    for (var k = 0; k < tous.size(); k++) { var it = tous.get(k); if (!(it instanceof AIP)) continue; var ok = false; try { ok = it.isPartValidForPackDef(d, v.subDefinition, true) } catch (e) {} if (!ok) continue; var nom = '' + it.definition.systemName; if (!choix) choix = it; if (pref.indexOf(nom) >= 0) { choix = it; break } }
    if (!choix) { poses.push('emplacement ' + i + ' ' + types + ' : AUCUNE PIECE COMPATIBLE'); continue }
    var r = null; try { r = v.addPartFromStack(choix.getNewStack(null), WP, i, false, true) } catch (e) { poses.push('emplacement ' + i + ' ERREUR ' + e); continue }
    poses.push('emplacement ' + i + ' ' + types + ' : ' + choix.definition.systemName + (r ? ' pose' : ' REFUSE'))
  }
  var o = zcInfo(v)
  zLog('CONDUITE pieces ajoutees a ' + o.nom + ' : ' + poses.join(' ; '))
  zLog('CONDUITE apres ajout : moteurs ' + o.moteurs + ', roues ' + o.roues + ', sieges ' + o.sieges + ', complet ' + o.complet)
}
function zcMien(p) { var r = null; zListeVehicules(p).forEach(v => { if (('' + v.uniqueUUID) == ZC.cdId) r = v }); return r }
function zcSuivi(nom) { zSp(p => { var v = zcMien(p); if (!v) { zLog('CONDUITE ' + nom + ' : vehicule introuvable'); return } var e = v.engines.size() ? v.engines.get(0) : null; var dx = v.position.x - ZC.cd0[0], dz = v.position.z - ZC.cd0[2]
  zLog('CONDUITE ' + nom + ' : position ' + Math.round(v.position.x) + ' ' + Math.round(v.position.y) + ' ' + Math.round(v.position.z) + ', parcouru ' + Math.sqrt(dx * dx + dz * dz).toFixed(1) + ' blocs, vitesse ' + (v.velocity * 20).toFixed(1) + ' blocs/s, moteur ' + (e ? (e.running ? 'tourne' : 'arrete') + ' a ' + Math.round(e.rpm) + ' tr/min, rapport ' + e.currentGearVar.currentValue : 'absent') + ', gaz ' + v.throttleVar.currentValue + ', frein main ' + v.getOrCreateVariable('p_brake').currentValue + ', carburant ' + Math.round(v.fuelTank.getFluidLevel()) + ', electricite ' + v.electricPower.toFixed(1) + ', vie joueur ' + p.health.toFixed(0) + ', monture ' + (p.getVehicle() ? 'oui' : 'non')) }) }
function zSommeil(on) { try { Java.loadClass('fr.atheria.correctifs.SommeilVehicules').ACTIF = on; zLog('sommeil des vehicules : ' + (on ? 'ACTIF' : 'COUPE')) } catch (x) { zLog('ERREUR interrupteur sommeil ' + x) } }
function zTickServeur(nom) { zSp(p => zLog('TICK SERVEUR ' + nom + ' : ' + (p.server.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms en moyenne')) }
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
// --- corrections du 04/12 : vues des conducteurs, autonomie, pompes
function zVehiculeNomme(p, mot) { var best = null, d = 400; zListeVehicules(p).forEach(v => { var dx = v.position.x - p.x, dz = v.position.z - p.z, dd = Math.sqrt(dx * dx + dz * dz), o = zcInfo(v); if (dd < d && o.sieges >= 1 && ('' + o.nom).toLowerCase().indexOf(mot == 'pickup' ? 'pick-up' : mot) >= 0 && ('' + o.nom).toLowerCase().indexOf('brûl') < 0) { d = dd; best = v } }); return best }
function zCoinces(L) {
  var l = []
  L.forEach(c => {
    l.push(S('co ' + c[0] + ' aller', () => zCmd('tp @s ' + (c[1] + 0.5) + ' ' + (c[2] + 9) + ' ' + (c[3] + 7.5) + ' 180 50'), { w: 100 }))
    l.push(S('co ' + c[0] + ' blocs', () => zSp(p => {
      var BP = Java.loadClass('net.minecraft.core.BlockPos'), lv = p.level
      for (var dy = 2; dy >= -1; dy--) {
        var lignes = []
        for (var dz = -4; dz <= 4; dz++) { var s = ''; for (var dx = -4; dx <= 4; dx++) { var st = lv.getBlockState(new BP(c[1] + dx, c[2] + dy, c[3] + dz)), n = ('' + st.getBlock().getDescriptionId()).replace(/^block\./, '').replace(/^minecraft\./, ''); s += (st.isAir() ? '.' : n) + ',' } lignes.push(s) }
        zLog('COINCE ' + c[0] + ' y' + (c[2] + dy) + ' : ' + lignes.join(' | '))
      }
    }), { w: 30, shot: 'coince_' + c[0] }))
    l.push(S('co ' + c[0] + ' pause', () => {}, { w: 30 }))
  })
  return l
}
function zVues(noms) {
  var l = []
  noms.forEach(nom => {
    l.push(S('vu ' + nom + ' monter', () => zSp(p => {
      ZC.vuOk = false
      var v = zVehiculeNomme(p, nom); if (!v) { zLog('VUE ' + nom + ' : aucun a 400 blocs'); return }
      var WP = Java.loadClass('mcinterface1211.WrapperPlayer'), siege = null
      v.allParts.forEach(q => { if (!siege && q instanceof ZC.jv.S) siege = q })
      if (!siege) { zLog('VUE ' + nom + ' : pas de siege'); return }
      p.teleportTo(v.position.x + 3, v.position.y + 1, v.position.z)
      ZC.vuV = [v.position.x, v.position.y, v.position.z, v.orientation.angles.y]
      zLog('VUE ' + nom + ' : ' + zcInfo(v).nom + ' a ' + Math.round(v.position.x) + ' ' + Math.round(v.position.y) + ' ' + Math.round(v.position.z) + ', monter -> ' + siege.setRider(WP.getWrapperFor(p), true)); ZC.vuOk = true
    }), { w: 60 }))
    l.push(S('vu ' + nom + ' regard', () => { if (!ZC.vuOk) return; zCam(1); var p = Client.player; p.setXRot(0) }, { w: 40, shot: 'vue_' + nom, fin: () => { if (!ZC.vuOk) return; try { var c = Client.gameRenderer.getMainCamera().getPosition(); zLog('VUE ' + nom + ' oeil : ' + (c.x - ZC.vuV[0]).toFixed(2) + ' ' + (c.y - ZC.vuV[1]).toFixed(2) + ' ' + (c.z - ZC.vuV[2]).toFixed(2) + ' par rapport au vehicule (lacet du vehicule ' + Math.round(ZC.vuV[3]) + ')') } catch (e) { zLog('VUE oeil ERREUR ' + e) } } }))
    l.push(S('vu ' + nom + ' pause', () => {}, { w: 50 }))
    l.push(S('vu ' + nom + ' bas', () => { if (ZC.vuOk) Client.player.setXRot(22) }, { w: 50 }))
    l.push(S('vu ' + nom + ' bas photo', () => {}, { w: 40, shot: 'vue_' + nom + '_bas' }))
    l.push(S('vu ' + nom + ' pause 2', () => {}, { w: 50 }))
    l.push(S('vu ' + nom + ' descendre', () => zSp(p => { zListeVehicules(p).forEach(v => v.allParts.forEach(q => { if (q.rider != null) q.removeRider() })) }), { w: 30 }))
  })
  return l
}
function zPleinDebut(v, nom) { ZC.pl = { nom: nom, t: Date.now(), n: v.fuelTank.getFluidLevel(), x: v.position.x, z: v.position.z } }
function zPleinFin(v) {
  if (!v || !ZC.pl) return
  var s = (Date.now() - ZC.pl.t) / 1000, bu = ZC.pl.n - v.fuelTank.getFluidLevel(), max = v.fuelTank.getMaxLevel()
  var dx = v.position.x - ZC.pl.x, dz = v.position.z - ZC.pl.z, dist = Math.sqrt(dx * dx + dz * dz), e = v.engines.size() ? v.engines.get(0) : null
  var parS = bu / s
  zLog('PLEIN ' + ZC.pl.nom + ' : ' + bu.toFixed(1) + ' mB en ' + s.toFixed(0) + ' s (' + parS.toFixed(2) + ' mB/s), ' + dist.toFixed(0) + ' blocs, regime ' + (e ? Math.round(e.rpm) : '?') + ' ; un plein de ' + max + ' mB tiendrait ' + (parS > 0 ? Math.round(max / parS / 60) + ' min' : 'sans fin') + (dist > 5 && parS > 0 ? ', soit ' + Math.round(max / parS * dist / s) + ' blocs a cette allure' : '') + ' ; un bidon (3000 mB) ' + (parS > 0 ? Math.round(3000 / parS / 60) + ' min' : '?'))
}
function zPompes(p) {
  var WW = Java.loadClass('mcinterface1211.WrapperWorld'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D'), WP = Java.loadClass('mcinterface1211.WrapperPlayer'), BP = Java.loadClass('net.minecraft.core.BlockPos')
  var w = WW.getWrapperFor(p.level), l = []
  for (var x = 2556; x <= 2620; x++) for (var z = -2882; z <= -2818; z++) for (var y = 62; y <= 74; y++) { if (('' + p.level.getBlockState(new BP(x, y, z)).getBlock().builtInRegistryHolder().key().location()) == 'mts:fuelpump') l.push([x, y, z]) }
  zLog('POMPES station de Longoni : ' + l.length + ' pompes')
  ZC.pompe = null
  l.forEach(q => { var te = w.getTileEntity(new P3(q[0], q[1], q[2])); if (!te || !te.getTank) return; var t = te.getTank(); zLog('POMPE ' + q.join(' ') + ' : ' + Math.round(t.getFluidLevel()) + ' mB ' + t.getFluid()); if (!ZC.pompe && t.getFluidLevel() > 500) ZC.pompe = q })
  if (!ZC.pompe) { if (l.length) { zLog('POMPES : toutes vides, je force une livraison (/test pompe)'); p.teleportTo(l[0][0] + 1.5, l[0][1], l[0][2] + 0.5); p.server.runCommandSilent('execute as ' + p.username + ' run test pompe'); ZC.pompe = l[0] } else return }
  // un vehicule a cote de la pompe : le plus proche a 16 blocs, sinon rien
  var best = null, d = 16
  zListeVehicules(p).forEach(v => { var dx = v.position.x - ZC.pompe[0], dz = v.position.z - ZC.pompe[2], dd = Math.sqrt(dx * dx + dz * dz); if (dd < d) { d = dd; best = v } })
  if (!best) { zLog('POMPE : aucun vehicule a 16 blocs de la pompe ' + ZC.pompe.join(' ')); return }
  ZC.cdId = '' + best.uniqueUUID
  // la pompe doit donner le carburant du moteur (essence ou diesel) : on prend la plus proche du vehicule qui convient
  try {
    var ft = best.engines.size() ? ('' + best.engines.get(0).definition.engine.fuelType) : '', veut = ft == 'diesel' ? 'diesel' : 'gasoline', mieux = null, dm = 15
    l.forEach(q => { var te2 = w.getTileEntity(new P3(q[0], q[1], q[2])); if (!te2 || !te2.getTank) return; var t2 = te2.getTank(); if (('' + t2.getFluid()) != veut || t2.getFluidLevel() < 500) return; var ddx = best.position.x - q[0], ddz = best.position.z - q[2], d2 = Math.sqrt(ddx * ddx + ddz * ddz); if (d2 < dm) { dm = d2; mieux = q } })
    zLog('POMPE moteur ' + ft + ' -> pompe ' + veut + ' ' + (mieux ? mieux.join(' ') + ' a ' + dm.toFixed(1) + ' blocs' : 'introuvable a 15 blocs du vehicule'))
    if (mieux) ZC.pompe = mieux
  } catch (e) { zLog('POMPE choix : ' + e) }
  var o = zcInfo(best)
  zLog('POMPE vehicule voisin : ' + o.nom + ' a ' + d.toFixed(1) + ' blocs, moteurs ' + o.moteurs + ', reservoir ' + o.carbu + '/' + o.max)
  if (!o.moteurs) zcCompleter(p, best)
  p.teleportTo(ZC.pompe[0] + 1.5, ZC.pompe[1], ZC.pompe[2] + 0.5)
  var te = w.getTileEntity(new P3(ZC.pompe[0], ZC.pompe[1], ZC.pompe[2]))
  try { zLog('POMPE clic du joueur -> ' + te.interact(WP.getWrapperFor(p))) } catch (e) { zLog('POMPE clic ERREUR ' + e) }
}
function zPompesApres(p) {
  if (!ZC.pompe) return
  var WW = Java.loadClass('mcinterface1211.WrapperWorld'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  var te = WW.getWrapperFor(p.level).getTileEntity(new P3(ZC.pompe[0], ZC.pompe[1], ZC.pompe[2])), v = zcMien(p)
  zLog('POMPE apres : pompe ' + (te ? Math.round(te.getTank().getFluidLevel()) : '?') + ' mB, vehicule ' + (v ? Math.round(v.fuelTank.getFluidLevel()) + ' mB ' + v.fuelTank.getFluid() : '?'))
}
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
// ---- banc parkour (retour beta 05/12, point 14) : murs de 2 a 4 blocs, differents blocs, saut sur place puis course verticale
var PK_Z = -2853, PK_MURS = [
  { n: 'pierre 2', x: 2187, h: 2, b: ['stone', 'stone'] },
  { n: 'pierre 3', x: 2191, h: 3, b: ['stone', 'stone', 'stone'] },
  { n: 'pierre 4', x: 2195, h: 4, b: ['stone', 'stone', 'stone', 'stone'] },
  { n: 'pierre 2 + dalle', x: 2199, h: 2.5, b: ['stone', 'stone', 'stone_slab'] },
  { n: 'pierre 3 + dalle', x: 2203, h: 3.5, b: ['stone', 'stone', 'stone', 'stone_slab'] },
  { n: 'feuilles 3', x: 2211, h: 3, b: ['oak_leaves[persistent=true]', 'oak_leaves[persistent=true]', 'oak_leaves[persistent=true]'] },
  { n: 'verre 3', x: 2215, h: 3, b: ['glass', 'glass', 'glass'] },
  { n: 'muret 3', x: 2219, h: 3.5, b: ['cobblestone_wall', 'cobblestone_wall', 'cobblestone_wall'] },
  { n: 'terre 2 + chemin', x: 2223, h: 2.9375, b: ['dirt', 'dirt', 'dirt_path'] },
  { n: 'pierre 3 + tapis', x: 2227, h: 3.0625, b: ['stone', 'stone', 'stone', 'white_carpet'] },
  { n: 'pierre 3 + barriere', x: 2207, h: 4.5, b: ['stone', 'stone', 'stone', 'oak_fence'] }
]
function pkTouche(nom, on) { try { var l = Client.options.keyMappings; for (var i = 0; i < l.length; i++) if (('' + l[i].getName()) == nom) { l[i].setDown(on); return true } } catch (e) {} return false }
function pkLacher() { zToutLacher(); pkClicDroit(false); ['key.parcool.hang', 'key.parcool.fast_move', 'key.parcool.slide_down', 'key.parcool.horizontal_wall_run'].forEach(k => pkTouche(k, false)) }
function pkActions() { var r = []; try { var pk = Java.loadClass('com.alrex.parcool.common.Parkourability').get(Client.player); var it = pk.getActions().iterator(); while (it.hasNext()) { var a = it.next(); try { if (a.isDoing()) r.push(('' + a).replace(/@.*/, '').replace(/.*\./, '')) } catch (e) { if (!ZC.pkErr2) { ZC.pkErr2 = true; zLog('PK action illisible ' + a.getClass().getName() + ' : ' + e) } } } } catch (e) { if (!ZC.pkErr) { ZC.pkErr = true; zLog('PK actions illisibles : ' + e) } } return r }
function pkEndurance() { try { var st = Java.loadClass('com.alrex.parcool.common.Parkourability').get(Client.player).getStamina(); try { return '' + st.value() } catch (e) {} try { return '' + st.get() } catch (e) {} return '' + st } catch (e) { return '?' } }
function pkClicDroit(on) { try { var IC = Java.loadClass('com.mojang.blaze3d.platform.InputConstants'); Java.loadClass('net.minecraft.client.KeyMapping').set(IC.getKey('key.mouse.right'), on) } catch (e) { if (!ZC.pkErr3) { ZC.pkErr3 = true; zLog('PK clic droit impossible : ' + e) } } }
function pkPose(n, on) { if (n == 'clicdroit') pkClicDroit(on); else if (n.indexOf('key.') == 0) pkTouche(n, on); else zKey(n, on) }
function pkT(n, on) { ZC.pk.tenir[n] = on; pkPose(n, on) }
function pkTenir() { var t = ZC.pk.tenir; for (var n in t) pkPose(n, t[n]) }
function pkEssai(m, methode) {
  var sol = 200, but = sol + m.h - 0.12
  return S('pk ' + m.n + ' ' + methode, () => {
    pkLacher(); Client.setScreen(null)
    zCmd('tp @s ' + (m.x + 0.5) + ' ' + sol + ' ' + (methode != 'course' ? (PK_Z + 1.31) : (PK_Z + 7.5)) + ' 180 ' + (methode != 'course' ? '-10' : '-40'))
    zCmd('effect clear @s'); ZC.pk = { tenir: {}, t0: Date.now(), ph: 0, tk: 0, ymax: 0, accr: 0, immobile: 0, vues: {}, res: '', yprec: 0, tph: 0 }
  }, { w: 10, max: 500, until: () => {
    var k = ZC.pk, pl = Client.player, y = pl.getY(), e = Date.now() - k.t0; pkTenir()
    k.tk++; if (y - sol > k.ymax) k.ymax = y - sol
    pkActions().forEach(a => { if (!k.vues[a]) k.vues[a] = k.tk })
    var dy = Math.abs(y - k.yprec); k.yprec = y
    if (k.ph == 0) { if (e > 2500) { k.ph = 1; k.tph = k.tk; k.endu = pkEndurance(); pkT('keyUp', true); if (methode != 'course') { if (methode == 'clic') pkT('clicdroit', true); pkT('keyJump', true) } else { pkT('keySprint', true) } } return false }
    if (k.ph == 1) {
      if (k.tk - k.tph == 15 || k.tk - k.tph == 60) { var fx = []; try { pl.getActiveEffects().forEach(x => fx.push('' + x.getEffect().getRegisteredName() + ' niv ' + x.getAmplifier() + ' reste ' + x.getDuration())) } catch (e) { fx.push('?' + e) } var st = '?'; try { var ss = Java.loadClass('com.alrex.parcool.common.Parkourability').get(pl).getStamina(); st = ss.value() + '/' + ss.max() + ' epuise ' + ss.isExhausted() } catch (e) { st = '?' + e } zLog('PK dbg ' + m.n + ' ' + methode + ' t' + (k.tk - k.tph) + ' : z ' + pl.getZ().toFixed(2) + ' y ' + y.toFixed(2) + ' vitesse ' + pl.getDeltaMovement().horizontalDistance().toFixed(3) + ' sprint ' + pl.isSprinting() + ' pose ' + pl.getPose() + ' lent ' + pl.isMovingSlowly() + ' sol ' + pl.onGround() + ' faim ' + pl.getFoodData().getFoodLevel() + ' effets ' + fx.join(',') + ' ecran ' + (Client.screen ? ('' + Client.screen).split('@')[0] : 'aucun') + ' avant ' + Client.options.keyUp.isDown() + ' endurance ' + st + ' actions ' + pkActions().join(',')) }
      if (methode == 'course' && !k.saut && pl.getZ() <= PK_Z + 1.9) { k.saut = k.tk; pkT('keyJump', true); pkT('clicdroit', true) }
      if (pl.onGround() && y >= but) { k.res = 'OK monte sans s accrocher'; return true }
      if (!pl.onGround() && y - sol > 0.4 && dy < 0.003) k.immobile++; else k.immobile = 0
      if (k.immobile >= 6) { k.accr = y - sol; k.ph = 2; k.tph = k.tk; pkT('keyJump', false); return false }
      if (k.tk - k.tph > 120) { k.res = 'KO pas accroche'; return true }
      return false
    }
    if (k.ph == 2) {
      var d = k.tk - k.tph
      if (d == 5) pkT('keyJump', true)
      if (d == 12) { pkT('keyJump', false); pkT('clicdroit', false) }
      if (pl.onGround() && y >= but) { k.res = 'OK accroche puis hisse'; return true }
      if (d > 80) { k.res = (pl.onGround() && y < sol + 0.5) ? 'KO accroche puis retombe' : 'KO accroche mais pas hisse'; return true }
      return false
    }
    return true
  }, shot: methode == 'course' ? ('pk_' + m.n.replace(/[^a-z0-9]+/g, '_')) : null, fin: () => {
    var k = ZC.pk; pkLacher(); if (!k.res) k.res = 'KO delai'
    var v = []; for (var a in k.vues) v.push(a + '@' + k.vues[a])
    zLog('PK ' + m.n + ' (haut ' + m.h + ') ' + methode + ' : ' + k.res + ' ; sommet du saut ' + k.ymax.toFixed(2) + ' ; accroche a ' + (k.accr ? k.accr.toFixed(2) : 'non') + ' ; position finale y+' + (Client.player.getY() - sol).toFixed(2) + ' ; endurance ' + k.endu + ' ; actions ' + (v.join(' ') || 'aucune'))
  } })
}
var PK_ETAPES = [
  S('pk depart', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('forceload add 2184 -2856 2231 -2844'); try { var IC = Java.loadClass('com.mojang.blaze3d.platform.InputConstants'); Client.options.keySprint.setKey(IC.getKey('key.keyboard.r')); Java.loadClass('net.minecraft.client.KeyMapping').resetMapping(); zLog('PK course du joueur deplacee sur R (comme un joueur qui change sa touche)') } catch (e) { zLog('PK rebind sprint impossible : ' + e) } zCmd('item replace entity @s hotbar.8 with air'); try { Client.player.getInventory().selected = 8 } catch (e) { zLog('PK main vide : ' + e) } ZC.b5t = Date.now() }, { w: 20, max: 300, until: () => Date.now() - ZC.b5t > 4000 }),
  S('pk dalle', () => { zCmd('fill 2184 199 -2856 2231 199 -2844 minecraft:stone'); PK_MURS.forEach(m => { m.b.forEach((b, i) => zCmd('fill ' + (m.x - 1) + ' ' + (200 + i) + ' ' + PK_Z + ' ' + (m.x + 1) + ' ' + (200 + i) + ' ' + PK_Z + ' minecraft:' + b)); if (m.toit) zCmd('fill ' + (m.x - 1) + ' 204 ' + PK_Z + ' ' + (m.x + 1) + ' 204 ' + (PK_Z + 2) + ' minecraft:stone') }); ZC.b5t = Date.now() }, { w: 20, max: 300, until: () => Date.now() - ZC.b5t > 2500 }),
  S('pk sur la dalle', () => { zCmd('tp @s 2205.5 200.2 -2846.5 180 10'); zCmd('effect give @s minecraft:saturation 600 0 true'); ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 6000, shot: 'pk_banc', fin: () => { var n = 0; try { var l = Client.options.keyMappings; for (var i = 0; i < l.length; i++) if (('' + l[i].getName()).indexOf('key.parcool') == 0) { n++; zLog('PK touche ' + l[i].getName() + ' = ' + l[i].getKey().getName()) } } catch (e) {} zLog('PK banc pret, ' + n + ' touches ParCool, endurance ' + pkEndurance()) } })
]
PK_MURS.forEach(m => { PK_ETAPES.push(pkEssai(m, 'auto')); PK_ETAPES.push(S('pk repos', () => { pkLacher() }, { w: 60 })); PK_ETAPES.push(pkEssai(m, 'clic')); PK_ETAPES.push(S('pk repos', () => { pkLacher() }, { w: 60 })); PK_ETAPES.push(pkEssai(m, 'clic')); PK_ETAPES.push(S('pk repos', () => { pkLacher() }, { w: 60 })); PK_ETAPES.push(pkEssai(m, 'course')); PK_ETAPES.push(S('pk repos', () => { pkLacher() }, { w: 60 })) })
PK_ETAPES.push(S('pk menage', () => { pkLacher(); zCmd('tp @s 2359.5 67 -3049.5 180 0'); zCmd('fill 2184 199 -2856 2231 206 -2844 minecraft:air'); zCmd('forceload remove 2184 -2856 2231 -2844') }, { w: 100 }))
var PNJ_HAMEAU = { x: 2413.5, y: 67, z: -2762.5, regard: 45 }
// ---- menu Echap (Mika 6/12) : relevé des boutons et image
function paListe(tag) { try { var e = Client.screen; zLog('PA ' + tag + ' ecran ' + ('' + e).split('@')[0]); e.children().forEach(w => { var m = ''; try { m = '' + w.getMessage().getString() } catch (x) {} var r = ''; try { r = ' x' + w.getX() + ' y' + w.getY() + ' l' + w.getWidth() + ' h' + w.getHeight() + ' vis ' + w.visible } catch (x) {} zLog('PA   ' + ('' + w).replace(/@.*/, '') + ' « ' + m + ' »' + r) }) } catch (e) { zLog('PA liste ' + e) } }
var PA_ETAPES = [
  S('pa ouvrir', () => { ZC.paGarder = true; Client.setScreen(new (Java.loadClass('net.minecraft.client.gui.screens.PauseScreen'))(true)) }, { w: 60, shot: 'pa_menu', fin: () => paListe('menu') }),
  S('pa fermer', () => { ZC.paGarder = false; Client.setScreen(null) }, { w: 30 })
]
// ---- apparence (Mika 6/12 : clic sur Apparence = kick puis crash) et chien bloque contre un vehicule
function apChien() { var r = null; try { Client.level.entitiesForRendering().forEach(e => { if (('' + e.getType().toString()).indexOf('atheria_accueil') >= 0) r = e }) } catch (x) {} return r }
function apEcran() { return ('' + Client.screen).split('@')[0] }
var AP_ETAPES = [
  // 6/12 essai 1 : le joueur se noyait au point d'apparition (3215 47 -678) et l'ecran de mort cachait la garde-robe
  S('ap abri', () => { Client.setScreen(null); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:water_breathing infinite 0 true'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 60, max: 1200, until: () => Client.player && Client.player.isAlive() }),
  S('ap pause', () => { ZC.paGarder = true; Client.setScreen(new (Java.loadClass('net.minecraft.client.gui.screens.PauseScreen'))(true)) }, { w: 40 }),
  S('ap clic pause', () => { var b = null; Client.screen.children().forEach(w => { try { if (('' + w.getMessage().getString()) == 'Apparence') b = w } catch (x) {} }); zLog('AP bouton Apparence du menu Echap : ' + (b ? 'trouve' : 'ABSENT')); if (b) b.onPress() }, { w: 80, shot: 'ap_apres_clic_pause', fin: () => zLog('AP ecran apres clic (pause) : ' + apEcran()) }),
  S('ap attente', () => {}, { w: 200 }),
  S('ap retour', () => { ZC.paGarder = false; Client.setScreen(null) }, { w: 30 }),
  S('ap direct', () => { Java.loadClass('fr.atheria.accueil.client.MenuAtheria').ouvrirApparence(null) }, { w: 80, shot: 'ap_direct_en_partie', fin: () => zLog('AP ecran direct en partie : ' + apEcran()) }),
  S('ap attente', () => {}, { w: 200 }),
  S('ap fin', () => { Client.setScreen(null) }, { w: 20 })
]
// 6/12 (Mika : le chien traverse les PNJ en rang) : villageois de l'essai poses en travers de la route a z -2856.5 ;
// a chaque tick on regarde si la boite du chien chevauche celle d'un villageois proche de cette ligne (les tags ne vont pas au client)
function cvPnjs() { var r = []; try { Client.level.entitiesForRendering().forEach(e => { if (('' + e.getType().toString()).indexOf('villager') >= 0 && Math.abs(e.z + 2856.5) < 1.5 && Math.abs(e.x - 2483.5) < 3) r.push(e) }) } catch (x) {} return r }
function cvDans() { var c = apChien(); if (!c) return null; var b = c.getBoundingBox(); return cvPnjs().some(v => b.intersects(v.getBoundingBox())) }
function cvSuivre() { var d = cvDans(); if (d === null) return; ZC.cvTicks = (ZC.cvTicks || 0) + 1; if (d) { ZC.cvDansTicks = (ZC.cvDansTicks || 0) + 1; if (!ZC.cvDansVu) { ZC.cvDansVu = true; var c = apChien(); zLog('CV CHEVAUCHEMENT chien/PNJ a ' + Math.round(c.x * 10) / 10 + ' ' + Math.round(c.z * 10) / 10); zShot('cv_dans_pnj') } } }
// 6/12 (Mika : « en posant un bloc, il disparait et ne revient pas dans l'inventaire ») : pose refusee dans l'enceinte de Longoni,
// compte du bloc en main cote CLIENT avant / juste apres / 2 s apres, sans ouvrir l'inventaire ; compte cote serveur en parallele
function poCompte(t) { try { var s = Client.player.getMainHandItem(); zLog('PO ' + t + ' : client ' + s.getCount() + ' ' + s.getItem().toString() + ' (slot ' + Client.player.getInventory().selected + ')') } catch (x) { zLog('PO ' + t + ' : client ?') } zSp(p => zLog('PO ' + t + ' : serveur ' + p.getMainHandItem().getCount())) }
function poClic() { try { var hr = Client.hitResult; zLog('PO visee ' + (hr ? hr.getType() + ' ' + (hr.getBlockPos ? hr.getBlockPos() : '') : 'aucune')); if (hr && ('' + hr.getType()) == 'BLOCK') { var r = Client.gameMode.useItemOn(Client.player, ZH.MAIN_HAND, hr); Client.player.swing(ZH.MAIN_HAND); zLog('PO clic droit : ' + r) } } catch (x) { zLog('ERREUR PO clic ' + x) } }
var PO_ETAPES = [
  S('po depart', () => { Client.setScreen(null); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tp @s 2483.5 68 -2832.5 180 70'); zCmd('item replace entity @s hotbar.0 with minecraft:oak_planks 16') }, { w: 100, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null }),
  S('po visee', () => { Client.player.getInventory().selected = 0; Client.player.setXRot(70) }, { w: 30, shot: 'po_1_avant', fin: () => poCompte('avant') }),
  S('po pose 1', () => poClic(), { w: 2, fin: () => poCompte('juste apres (2 ticks)') }),
  S('po attente 1', () => {}, { w: 40, shot: 'po_2_apres_2s', fin: () => poCompte('2 s apres') }),
  S('po pose 2', () => poClic(), { w: 2, fin: () => poCompte('2e pose, juste apres') }),
  S('po attente 2', () => {}, { w: 60, shot: 'po_3_apres_3s', fin: () => poCompte('2e pose, 3 s apres') }),
  S('po fin', () => { zCmd('clear @s minecraft:oak_planks') }, { w: 20 })
]

// ===== 6/12 PR 89 (retours de Mika) =====
// musique de chargement : relevee des le lancement, toutes les 10 ticks, jusqu'a 20 s apres la fin de la carte de chargement
var MU = { t: 0, fin: 0, vu: false, son: null, ecoute: false, err: false, cpt: 0 }
// sans reflexion (KubeJS l'interdit) : un ecouteur de sons public capte l'instance de la musique de chargement
function muEcoute() {
  if (MU.ecoute) return
  var sm = Client.getSoundManager(); if (!sm) return
  MU.ecoute = true
  sm.addListener((son, acc, portee) => { try { var n = '' + son, l = '' + son.getLocation(); if (l.indexOf('chargement_musique') >= 0) { MU.son = son; MU.cpt++; if (MU.cpt <= 3 || MU.cpt % 20 == 0) zLog('(n' + MU.cpt + ') ' + 'MU depart de la musique ' + l + ' (' + n + ') a t=' + (MU.t / 20) + 's ecran=' + prEcran() + ' monde=' + (Client.level ? 'oui' : 'non')) } } catch (x) {} })
  zLog('MU ecouteur de sons pose')
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  try {
    MU.t++
    muEcoute()
    if (!MU.volume && Client.options) { try { var SS = Java.loadClass('net.minecraft.sounds.SoundSource'); Client.options.getSoundSourceOptionInstance(SS.MASTER).set(0.02); Client.options.getSoundSourceOptionInstance(SS.MUSIC).set(0.5); MU.volume = true; zLog('MU volume general 0,02 / musique 0,5 (quasi muet, pour que le son joue vraiment)') } catch (x) { MU.volume = true; zLog('MU volume ? ' + x) } }
    if (MU.son && MU.fin >= 0) { try { var st = MU.son.isStopped(), vo = Math.round(MU.son.getVolume() * 100) / 100, ac = Client.getSoundManager().isActive(MU.son), ec = prEcran(), pt = '?'; try { pt = Java.loadClass('fr.atheria.accueil.client.SonChargement').protegee() } catch (x) {}
      var cle = st + '|' + ac + '|' + ec + '|' + pt + '|' + (MU.dv === undefined ? '' : (vo < MU.dv - 0.001 ? 'baisse' : vo > MU.dv + 0.001 ? 'hausse' : 'stable'))
      if (cle != MU.cle) { MU.cle = cle; zLog('MU1 t=' + (MU.t / 20) + 's lancement ' + MU.cpt + ' arretee=' + st + ' active=' + ac + ' volume=' + vo + ' (' + (MU.dv === undefined ? '-' : vo < MU.dv - 0.001 ? 'en baisse' : vo > MU.dv + 0.001 ? 'en hausse' : 'stable') + ') protegee=' + pt + ' ecran=' + ec + ' monde=' + (Client.level ? 'oui' : 'non')) }
      MU.dv = vo } catch (x) {} }
    if (MU.t % 5 || MU.fin < 0) return
    var ecran = prEcran()
    var vol = 'aucune', actif = false, prot = '?'
    try { prot = Java.loadClass('fr.atheria.accueil.client.SonChargement').protegee() } catch (x) {}
    if (MU.son) { actif = Client.getSoundManager().isActive(MU.son); vol = (actif ? '' : 'inactive ') + Math.round(MU.son.getVolume() * 100) / 100 + ' (lancements ' + MU.cpt + ')' }
    if (actif) MU.vu = true
    if (!MU.vu && !(Client.level && Client.screen != null)) return
    zLog('MU t=' + (MU.t / 20) + 's ecran=' + ecran + ' monde=' + (Client.level ? 'oui' : 'non') + ' protegee=' + prot + ' musique=' + vol)
    if (MU.vu && !actif && Client.level && Client.screen == null) { if (!MU.fin) MU.fin = MU.t }
    if (MU.fin > 0 && MU.t - MU.fin > 200) { MU.fin = -1; zLog('MU fin du releve') }
  } catch (x) { if (!MU.err) { MU.err = true; zLog('MU erreur ' + x) } }
})
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Pre', e => {
  try {
    if (!ZC.prVolOn || !Client.player) return
    var p = Client.player, v = ZC.prVol
    p.getAbilities().flying = true
    var dz = p.z - ZC.prVolZ
    if (v.n > 0) { if (dz < -0.5) { v.recul++; if (-dz > v.pire) v.pire = -dz; zLog('PR vol RECUL de ' + Math.round(-dz * 100) / 100 + ' bloc au tick ' + v.n) } else v.dist += dz }
    ZC.prVolZ = p.z; v.n++
    Client.options.keyUp.setDown(true); Client.options.keySprint.setDown(true)
    if (v.n % 20 == 0) zLog('PR vol t' + v.n + ' ' + zPos() + ' vitesse ' + Math.round(p.getDeltaMovement().horizontalDistance() * 100) / 100 + ' bloc/tick')
  } catch (x) {}
})
function prEcran() { if (!Client.screen) return '-'; var t = '' + Client.screen; t = t.split('@')[0]; return t.substring(t.lastIndexOf('.') + 1) }
function prCarte() { return Client.screen && ('' + Client.screen).indexOf('fr.atheria.hud.Carte@') == 0 ? Client.screen : null }
function prOuvrirCarte() {
  var km = null; Client.options.keyMappings.forEach(k => { var n = ('' + k.getName()).toLowerCase(); if (!km && n == 'gui.xaero_open_map') km = k })
  zLog('PR touche carte : ' + (km ? km.getName() + ' = ' + km.getTranslatedKeyMessage().getString() : 'INTROUVABLE'))
  if (km) { var KM = Java.loadClass('net.minecraft.client.KeyMapping'); KM.click(km.getKey()) }
}
// menu de la carte (hud 1.1.13, lu dans le bytecode) : ouvert au point du clic (borne a width-174 / height-22-16n),
// 170 px de large, 16 px par ligne : repere, liste (si Xaero), tp (si autorise). Point monde = floor(vx + (x - W/2)/echelle).
function prMenuClic(s, x, y) { ZC.prMx = x; ZC.prMy = y; s.mouseClicked(x, y, 1) }
function prMenuItem(s, i, n) { var mx = Math.min(ZC.prMx, s.width - 174), my = Math.min(ZC.prMy, s.height - 18 - 16 * n - 4); zLog('PR clic ligne ' + i + ' du menu a ' + Math.round(mx + 40) + ',' + Math.round(my + 16 * i + 8)); s.mouseClicked(mx + 40, my + 16 * i + 8, 0) }
function prSante(t) { var p = Client.player; zLog('PR ' + t + ' : client vie ' + Math.round(p.getHealth() * 10) / 10 + ' main ' + p.getMainHandItem().getCount() + ' ' + p.getMainHandItem().getItem()); zSp(sp => zLog('PR ' + t + ' : serveur vie ' + Math.round(sp.getHealth() * 10) / 10 + ' main ' + sp.getMainHandItem().getCount())) }
function prPains(t) { var n = 0, tot = 0, inv = Client.player.getInventory(); for (var i = 0; i < 36; i++) { var s = inv.getItem(i); if (!s.isEmpty() && ('' + s.getItem()).indexOf('bread') >= 0) { n++; tot += s.getCount() } } zLog('PR ' + t + ' : pain en ' + n + ' pile(s), ' + tot + ' au total') }
var PR_CAM = { n: 0, min: 99, max: -99, pmin: 99, pmax: -99 }
function prCam() { var c = Client.gameRenderer.getMainCamera(), p = Client.player; var d = c.getPosition().y - p.getEyeY(); PR_CAM.n++; if (d < PR_CAM.min) PR_CAM.min = d; if (d > PR_CAM.max) PR_CAM.max = d; var xr = c.getXRot() - p.getXRot(); if (xr < PR_CAM.pmin) PR_CAM.pmin = xr; if (xr > PR_CAM.pmax) PR_CAM.pmax = xr }
var PR_ETAPES = [
  S('pr depart', () => { Client.setScreen(null); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 100, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null }),
  // 3) carte : touche M, clic droit, menu, teleportation, repere
  S('pr carte ouvrir', () => prOuvrirCarte(), { w: 80, max: 400, until: () => prCarte() != null, fin: () => zLog('PR ecran carte : ' + (prCarte() ? 'ouvert' : 'NON (' + prEcran() + ')')) }),
  S('pr carte clic droit', () => { var s = prCarte(); if (s) prMenuClic(s, s.width / 2 + 60, s.height / 2 - 30) }, { w: 20, shot: 'pr_carte_menu' }),
  S('pr carte repere', () => { var s = prCarte(); if (s) prMenuItem(s, 0, 3) }, { w: 40, shot: 'pr_carte_repere_pose', fin: () => zLog('PR apres « Poser un repere » : ecran ' + prEcran()) }),
  S('pr carte repere ok', () => { if (Client.screen && !prCarte()) { var ok = false; Client.screen.children().forEach(w => { try { if (!ok && ('' + w.getMessage().getString()) == 'Confirmer') { w.onPress(); ok = true } } catch (x) {} }); zLog('PR bouton Confirmer : ' + (ok ? 'clique' : 'INTROUVABLE')) } }, { w: 30, shot: 'pr_carte_repere_valide', fin: () => zLog('PR apres Entree : ecran ' + prEcran()) }),
  S('pr carte repere 2', () => { Client.setScreen(null) }, { w: 20 }),
  S('pr carte rouvrir', () => prOuvrirCarte(), { w: 80, max: 400, until: () => prCarte() != null, shot: 'pr_carte_repere_visible' }),
  S('pr carte op', () => { Client.setScreen(null); zSp(sp => { sp.server.getPlayerList().op(sp.getGameProfile()); zLog('PR joueur passe operateur (survie)') }) }, { w: 30, fin: () => zLog('PR permission client niveau 2 : ' + Client.player.hasPermissions(2)) }),
  S('pr carte rouvrir 2', () => prOuvrirCarte(), { w: 60, max: 400, until: () => prCarte() != null }),
  S('pr carte clic droit 2', () => { var s = prCarte(); ZC.prAvant = [Math.round(Client.player.x), Math.round(Client.player.z)]; if (s) prMenuClic(s, s.width / 2 + 90, s.height / 2 + 40) }, { w: 20, shot: 'pr_carte_menu2' }),
  S('pr carte tp', () => { var s = prCarte(); if (s) prMenuItem(s, 2, 3) }, { w: 80, shot: 'pr_carte_apres_tp', fin: () => zLog('PR teleportation : avant ' + ZC.prAvant + ' (clic a +90,+40 px du centre) maintenant ' + Math.round(Client.player.x) + ' ' + Math.round(Client.player.y) + ' ' + Math.round(Client.player.z) + ', ecran ' + prEcran()) }),
  S('pr carte liste', () => { Client.setScreen(null); prOuvrirCarte() }, { w: 60, max: 400, until: () => prCarte() != null }),
  S('pr carte liste 2', () => { var s = prCarte(); if (s) { prMenuClic(s, s.width / 2 - 80, s.height / 2 + 20) } }, { w: 20 }),
  S('pr carte liste 3', () => { var s = prCarte(); if (s) prMenuItem(s, 1, 3) }, { w: 40, shot: 'pr_carte_mes_reperes', fin: () => zLog('PR « Mes reperes » : ecran ' + prEcran()) }),
  S('pr retour', () => { Client.setScreen(null); zSp(sp => sp.server.getPlayerList().deop(sp.getGameProfile())); zCmd('gamemode survival @s'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 60 }),
  // 4) stimpack en etant blesse
  S('pr blesse', () => { zCmd('effect clear @s minecraft:resistance'); zCmd('damage @s 8 minecraft:generic') }, { w: 30, fin: () => prSante('blesse') }),
  S('pr stimpack', () => { zCmd('item replace entity @s hotbar.1 with militaristic_armor:stimpack 3'); Client.player.getInventory().selected = 1 }, { w: 20, shot: 'pr_stim_avant', fin: () => prSante('stimpack en main') }),
  S('pr stimpack use', () => { try { zLog('PR usage : ' + Client.gameMode.useItem(Client.player, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR PR stim ' + x) } }, { w: 60, shot: 'pr_stim_apres', fin: () => prSante('3 s apres le stimpack') }),
  S('pr stimpack 2', () => {}, { w: 100, fin: () => prSante('8 s apres le stimpack') }),
  S('pr stim fin', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('clear @s militaristic_armor:stimpack') }, { w: 10 }),
  // 5) deux pains d'ages differents
  S('pr pain 1', () => { zCmd('clear @s minecraft:bread'); zCmd('give @s minecraft:bread 3') }, { w: 200, fin: () => prPains('pain 1 donne, 10 s plus tard') }),
  S('pr pain 2', () => { zCmd('give @s minecraft:bread 2') }, { w: 140, shot: 'pr_pains', fin: () => prPains('pain 2 donne (10 s d\'ecart), 7 s plus tard') }),
  // 6) emote a la 1re personne : la camera ne descend pas
  S('pr emote', () => { zCam(1); Client.player.getInventory().selected = 8; PR_CAM.n = 0; PR_CAM.min = 99; PR_CAM.max = -99; PR_CAM.pmin = 99; PR_CAM.pmax = -99; var E = Java.loadClass('fr.atheria.emotes.Emotes'); zLog('PR emotes connues : ' + E.liste().length); var nom = E.existe('aiguiser_assis') ? 'aiguiser_assis' : E.liste()[0]; ZC.prEmote = nom; zLog('PR emote jouee : ' + nom + ' -> ' + E.jouer(Client.player.getId(), nom, 0)) }, { w: 1 }),
  S('pr emote mesure', () => { prCam() }, { w: 1 })
]
for (var prk = 0; prk < 60; prk++) PR_ETAPES.push(S('pr emote mesure', () => prCam(), { w: 2, shot: prk == 30 ? 'pr_emote_1re_personne' : undefined }))
PR_ETAPES = PR_ETAPES.concat([
  S('pr emote bilan', () => { zLog('PR camera pendant l\'emote ' + ZC.prEmote + ' (' + PR_CAM.n + ' mesures) : hauteur camera - yeux de ' + Math.round(PR_CAM.min * 100) / 100 + ' a ' + Math.round(PR_CAM.max * 100) / 100 + ' bloc ; tangage camera - joueur de ' + Math.round(PR_CAM.pmin) + ' a ' + Math.round(PR_CAM.pmax) + ' degres'); try { Java.loadClass('fr.atheria.emotes.Emotes').arreter(Client.player.getId()) } catch (x) {} }, { w: 20 }),
  // 7) clic droit sur le chien guide : il s'assoit
  S('pr chien', () => { zCmd('tag @s add bakoutoubo_rencontre'); zCmd('atheria_accueil reveil @s porte 2483.5 68 -2829.5') }, { w: 200, fin: () => { var c = apChien(); zLog('PR chien : ' + (c ? c.getType() + ' a ' + Math.round(c.x) + ' ' + Math.round(c.z) : 'INTROUVABLE')) } }),
  S('pr chien pres', () => { var c = apChien(); if (c) zCmd('tp @s ' + (c.x + 1.5) + ' ' + c.y + ' ' + c.z) }, { w: 10 }),
  S('pr chien clic', () => { var c = apChien(); if (!c) return; zLog('PR distance au chien ' + Math.round(Client.player.distanceTo(c) * 10) / 10); ZC.prChienAvant = c.isInSittingPose ? c.isInSittingPose() : '?'; Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, c.position()); try { zLog('PR clic droit chien : ' + Client.gameMode.interact(Client.player, c, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR PR chien ' + x) } }, { w: 60, shot: 'pr_chien_assis', fin: () => { var c = apChien(); zLog('PR chien assis : avant ' + ZC.prChienAvant + ', apres ' + (c && c.isInSittingPose ? c.isInSittingPose() : '?')); zSp(sp => { try { var e = sp.level.getEntity(c.getId()); zLog('PR chien serveur : assis ' + (e && e.isOrderedToSit ? e.isOrderedToSit() : '?') + ', pose ' + (e && e.isInSittingPose ? e.isInSittingPose() : '?')) } catch (x) { zLog('PR chien serveur ? ' + x) } }) } }),
  // 8) creatif, vol rapide : pas de retour en arriere (Mouvement.libre dans atheria_admin 1.0.1)
  S('pr vol depart', () => { Client.setScreen(null); zCmd('gamemode creative @s'); zCmd('tp @s 2483.5 200 -2832.5 0 0'); ZC.prVol = { n: 0, recul: 0, pire: 0, dist: 0 } }, { w: 10 }),
  S('pr vol envol', () => { Client.player.getAbilities().flying = true; Client.player.onUpdateAbilities(); zCmd('tp @s 2483.5 200 -2832.5 0 0') }, { w: 50, fin: () => { Client.player.getAbilities().flying = true; Client.player.onUpdateAbilities(); zLog('PR vol : creatif ' + Client.player.isCreative() + ', vole ' + Client.player.getAbilities().flying + ', ' + zPos()) } }),
  S('pr vol rapide', () => { ZC.prVolT = 0; ZC.prVolOn = true; ZC.prVolZ = Client.player.z; Client.player.setYRot(0); Client.player.setXRot(0); Client.options.keyUp.setDown(true); Client.options.keySprint.setDown(true) }, { w: 160, shot: 'pr_vol', fin: () => { ZC.prVolOn = false; Client.options.keyUp.setDown(false); Client.options.keySprint.setDown(false); var v = ZC.prVol; zLog('PR vol rapide : ' + v.n + ' ticks, ' + Math.round(v.dist) + ' blocs parcourus, reculs ' + v.recul + ' (pire ' + Math.round(v.pire * 100) / 100 + ' bloc), position ' + zPos()) } }),
  S('pr vol fin', () => { zCmd('gamemode survival @s'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 60 }),
  S('pr fin', () => { zCam(1) }, { w: 20 })
])
// ===== 6-7/12 controle qualite multijoueur (copie locale du serveur, port 25590) : points a a r =====
// verifs serveur : /zzqc (zz_qc_serveur.js) ecrit [QC] dans le journal du serveur
var QC = { sons: false, ecoute: false }
function qcEcoute() {
  if (QC.ecoute) return; var sm = Client.getSoundManager(); if (!sm) return; QC.ecoute = true
  sm.addListener((son, acc, portee) => { try { if (!QC.sons || !Client.player) return; var l = '' + son.getLocation(), src = '' + son.getSource(); if (QC.filtre && !QC.filtre.test(l + ' ' + src)) return; var p = Client.player, dx = son.getX() - p.getX(), dy = son.getY() - p.getY(), dz = son.getZ() - p.getZ(); zLog('QC SON ' + src + ' ' + l + ' a ' + Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * 10) / 10 + ' bloc(s)') } catch (x) {} })
}
function qcEtat(t) { zLog('QC ' + t + ' : client vie ' + Math.round(Client.player.getHealth() * 10) / 10 + ' main ' + Client.player.getMainHandItem().getCount() + ' ' + Client.player.getMainHandItem().getItem() + ' pos ' + zPos()); zCmd('zzqc etat') }
function qcEffets() { var l = []; try { Client.player.getActiveEffects().forEach(e => l.push(('' + e.getEffect()).replace(/.*\[|\].*/g, '') + ' ' + e.getDuration())) } catch (x) { l.push('? ' + x) } return l.join(', ') || 'aucun' }
function qcPnj() { var best = null, d = 40, p = Client.player; Client.level.entitiesForRendering().forEach(e => { var t = '' + e.getType().toString(); if (t.indexOf('easy_npc') >= 0 || t.indexOf('humanoid') >= 0) { var dd = p.distanceTo(e); if (dd < d) { d = dd; best = e } } }); return best }
function qcBis() { var r = null; try { Client.level.players().forEach(p => { if (('' + p.getGameProfile().getName()) == 'QCbis') r = p }) } catch (x) {} return r }
function qcBisEtat() { var b = qcBis(); if (!b) return 'absent'; var t = 'pos ' + Math.round(b.x * 10) / 10 + ' ' + Math.round(b.y * 10) / 10 + ' ' + Math.round(b.z * 10) / 10 + ' passager ' + b.isPassenger(); try { var m = Java.loadClass('ichttt.mods.firstaid.common.util.CommonUtils').getExistingDamageModel(b); t += ' inconscient ' + (m ? m.isUnconscious() : '?') } catch (x) { t += ' inconscient ?' } return t }
function qcVisee(t) { var h = Client.hitResult, e = ''; try { e = h && h.getEntity ? '' + h.getEntity().getName().getString() : (h ? '' + h.getType() : 'rien') } catch (x) { e = '?' } var c = '?', r = '?', tx = '?'; try { c = PORTAGE_VISEE.cible ? '' + PORTAGE_VISEE.cible.getGameProfile().getName() : 'aucune'; r = JSON.stringify(PORTAGE_VISEE.refus); tx = (Client.player.getMainHandItem().isEmpty() ? '' : 'Main vide, puis ') + atheriaPortageTouche(Client.options.keyShift) + ' + ' + atheriaPortageTouche(Client.options.keyUse) + ' : le porter sur ton dos'; tx += ' ; erreur visee ' + PORTAGE_VISEE.erreur } catch (x) { c = 'ERREUR ' + x } zLog('QC q ' + t + ' : vise ' + e + ', cible de l astuce ' + c + ', refus recus ' + r + ', texte attendu « ' + tx + ' »') }
var QC_ETAPES = [
  S('qc depart', () => { Client.setScreen(null); qcEcoute(); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true'); zCmd('tp @s 2483.5 68 -2832.5 180 70') }, { w: 100, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null, fin: () => qcEtat('depart (op ' + Client.player.hasPermissions(2) + ')') }),
  // a, b) bloc refuse a Longoni : revient dans la main, message « Ici, on ne pose rien »
  S('qc pose prep', () => { zCmd('item replace entity @s hotbar.0 with minecraft:oak_planks 16'); Client.player.getInventory().selected = 0; Client.player.setXRot(70) }, { w: 40, shot: 'qc_a_avant', fin: () => qcEtat('a avant pose') }),
  S('qc pose 1', () => poClic(), { w: 2, fin: () => poCompte('a juste apres (2 ticks)') }),
  S('qc pose 1b', () => {}, { w: 14, shot: 'qc_b_message', fin: () => poCompte('a 0,8 s apres') }),
  S('qc pose 1c', () => {}, { w: 30, shot: 'qc_a_apres_2s', fin: () => qcEtat('a 2 s apres la pose') }),
  S('qc pose 2', () => poClic(), { w: 60, shot: 'qc_a_2e_pose', fin: () => qcEtat('a 2e pose, 3 s apres') }),
  S('qc pose fin', () => { zCmd('clear @s minecraft:oak_planks') }, { w: 10 }),
  // c) coup sur un habitant de la PAF dans l'enceinte : message + la garde riposte
  S('qc pnj liste', () => { zCmd('zzqc habitants'); var e = qcPnj(); ZC.qcPnj = e ? e.getId() : -1; zLog('QC c habitant le plus proche : ' + (e ? e.getType() + ' ' + (e.getCustomName() ? e.getCustomName().getString() : '-') + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) : 'AUCUN')); if (e) zCmd('tp @s ' + (e.x + 1.2) + ' ' + e.y + ' ' + e.z) }, { w: 30 }),
  S('qc pnj coup', () => { var e = Client.level.getEntity(ZC.qcPnj); if (!e) { zLog('QC c habitant perdu'); return } Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, e.getEyePosition()); zLog('QC c distance ' + Math.round(Client.player.distanceTo(e) * 10) / 10 + ', vie avant ' + e.getHealth()); Client.gameMode.attack(Client.player, e); Client.player.swing(ZH.MAIN_HAND) }, { w: 16, shot: 'qc_c_message', fin: () => { var e = Client.level.getEntity(ZC.qcPnj); zLog('QC c vie apres ' + (e ? e.getHealth() : '?')) } }),
  S('qc pnj riposte', () => { zCmd('zzqc cibles') }, { w: 60, shot: 'qc_c_riposte', fin: () => { zCmd('zzqc cibles'); qcEtat('c 3 s apres le coup') } }),
  S('qc pnj loin', () => { zCmd('tp @s 2407.5 67 -2759.5 0 0') }, { w: 100 }),
  // d) astuce du froid : givre force cote serveur
  S('qc froid', () => { zCmd('zzqc geler') }, { w: 30, fin: () => zCmd('zzqc geler') }),
  S('qc froid 2', () => { zCmd('zzqc geler') }, { w: 30, fin: () => zCmd('zzqc geler') }),
  S('qc froid 3', () => { zCmd('zzqc geler') }, { w: 40, shot: 'qc_d_astuce_froid', fin: () => zLog('QC d givre client ' + Client.player.getTicksFrozen()) }),
  S('qc froid 4', () => {}, { w: 60, shot: 'qc_d_astuce_froid_2' }),
  // e) deux pains d'ages differents
  S('qc pain 1', () => { zCmd('clear @s minecraft:bread'); zCmd('give @s minecraft:bread 3') }, { w: 200, fin: () => prPains('e pain 1 donne, 10 s plus tard') }),
  S('qc pain 2', () => { zCmd('give @s minecraft:bread 2') }, { w: 140, shot: 'qc_e_pains', fin: () => prPains('e pain 2 donne (10 s d\'ecart), 7 s plus tard') }),
  // f) stimpack en etant blesse
  S('qc blesse', () => { zCmd('effect clear @s minecraft:resistance'); zCmd('damage @s 8 minecraft:generic') }, { w: 30, fin: () => qcEtat('f blesse') }),
  S('qc stimpack', () => { zCmd('item replace entity @s hotbar.1 with militaristic_armor:stimpack 3'); Client.player.getInventory().selected = 1 }, { w: 20, shot: 'qc_f_avant', fin: () => qcEtat('f stimpack en main') }),
  S('qc stimpack use', () => { try { zLog('QC f usage : ' + Client.gameMode.useItem(Client.player, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR QC stim ' + x) } }, { w: 60, shot: 'qc_f_apres', fin: () => qcEtat('f 3 s apres le stimpack') }),
  S('qc stimpack 2', () => {}, { w: 100, fin: () => qcEtat('f 8 s apres le stimpack') }),
  S('qc stim fin', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('clear @s militaristic_armor:stimpack') }, { w: 10 }),
  // g) fusee eclairante : s'allume, 1 consommee
  S('qc fusee', () => { zCmd('time set 18000'); zCmd('item replace entity @s hotbar.2 with atheria:fusee_eclairante 3'); Client.player.getInventory().selected = 2; Client.player.setXRot(0) }, { w: 40, shot: 'qc_g_avant', fin: () => qcEtat('g fusee en main, lumiere aux pieds ' + Client.level.getBrightness(Java.loadClass('net.minecraft.world.level.LightLayer').BLOCK, Client.player.blockPosition())) }),
  S('qc fusee use', () => { try { zLog('QC g usage : ' + Client.gameMode.useItem(Client.player, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR QC fusee ' + x) } }, { w: 60, shot: 'qc_g_allumee', fin: () => qcEtat('g 3 s apres, lumiere aux pieds ' + Client.level.getBrightness(Java.loadClass('net.minecraft.world.level.LightLayer').BLOCK, Client.player.blockPosition())) }),
  S('qc fusee fin', () => { zCmd('time set 6000'); zCmd('clear @s atheria:fusee_eclairante') }, { w: 10 }),
  // h) carte : menu, repere a la bonne hauteur, teleportation (op), absente pour un non-op
  S('qc carte ouvrir', () => prOuvrirCarte(), { w: 80, max: 400, until: () => prCarte() != null, fin: () => zLog('QC h ecran carte : ' + (prCarte() ? 'ouvert' : 'NON (' + prEcran() + ')')) }),
  S('qc carte clic droit', () => { var s = prCarte(); if (s) prMenuClic(s, s.width / 2 + 60, s.height / 2 - 30) }, { w: 20, shot: 'qc_h_menu_op' }),
  S('qc carte repere', () => { var s = prCarte(); if (s) prMenuItem(s, 0, 3) }, { w: 40, shot: 'qc_h_repere_pose', fin: () => zLog('QC h apres « Poser un repere » : ecran ' + prEcran()) }),
  S('qc carte repere ok', () => { if (Client.screen && !prCarte()) { var ok = false; Client.screen.children().forEach(w => { try { if (!ok && ('' + w.getMessage().getString()) == 'Confirmer') { w.onPress(); ok = true } } catch (x) {} }); zLog('QC h bouton Confirmer : ' + (ok ? 'clique' : 'INTROUVABLE')) } }, { w: 30, shot: 'qc_h_repere_valide' }),
  S('qc carte reperes', () => { try { var l = []; Java.loadClass('xaero.common.HudMod').INSTANCE.getWaypointsManager().getWaypoints().getList().forEach(w => l.push(w.getName() + ' ' + w.getX() + ' ' + w.getY() + ' ' + w.getZ())); zLog('QC h reperes Xaero : ' + l.join(' ; ')) } catch (x) { zLog('QC h reperes Xaero ? ' + x) } }, { w: 5 }),
  S('qc carte tp 0', () => { Client.setScreen(null) }, { w: 10 }),
  S('qc carte tp 1', () => prOuvrirCarte(), { w: 60, max: 400, until: () => prCarte() != null }),
  S('qc carte tp 2', () => { var s = prCarte(); ZC.prAvant = [Math.round(Client.player.x), Math.round(Client.player.z)]; if (s) prMenuClic(s, s.width / 2 + 90, s.height / 2 + 40) }, { w: 20 }),
  S('qc carte tp 3', () => { var s = prCarte(); if (s) prMenuItem(s, 2, 3) }, { w: 100, shot: 'qc_h_apres_tp', fin: () => zLog('QC h teleportation (op) : avant ' + ZC.prAvant + ', maintenant ' + zPos() + ', ecran ' + prEcran()) }),
  S('qc carte deop', () => { Client.setScreen(null); zCmd('zzqc deop30') }, { w: 40, fin: () => zLog('QC h permission client niveau 2 apres deop : ' + Client.player.hasPermissions(2)) }),
  S('qc carte deop 2', () => prOuvrirCarte(), { w: 60, max: 400, until: () => prCarte() != null }),
  S('qc carte deop 3', () => { var s = prCarte(); if (s) prMenuClic(s, s.width / 2 + 60, s.height / 2 - 30) }, { w: 30, shot: 'qc_h_menu_non_op' }),
  S('qc carte reop', () => { Client.setScreen(null) }, { w: 500, until: () => Client.player.hasPermissions(2), fin: () => zLog('QC h op rendu : ' + Client.player.hasPermissions(2)) }),
  S('qc retour', () => { zCmd('gamemode survival @s'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 60 }),
  // i) camera pendant une emote et un bandage (1re personne)
  S('qc emote', () => { zCam(1); Client.player.getInventory().selected = 8; PR_CAM.n = 0; PR_CAM.min = 99; PR_CAM.max = -99; PR_CAM.pmin = 99; PR_CAM.pmax = -99; var E = Java.loadClass('fr.atheria.emotes.Emotes'); var nom = E.existe('aiguiser_assis') ? 'aiguiser_assis' : E.liste()[0]; ZC.prEmote = nom; zLog('QC i emote jouee : ' + nom + ' -> ' + E.jouer(Client.player.getId(), nom, 0)) }, { w: 1 })
]
for (var qck = 0; qck < 60; qck++) QC_ETAPES.push(S('qc emote mesure', () => prCam(), { w: 2, shot: qck == 30 ? 'qc_i_emote' : undefined }))
QC_ETAPES = QC_ETAPES.concat([
  S('qc emote bilan', () => { zLog('QC i camera pendant l\'emote ' + ZC.prEmote + ' (' + PR_CAM.n + ' mesures) : hauteur camera - yeux de ' + Math.round(PR_CAM.min * 100) / 100 + ' a ' + Math.round(PR_CAM.max * 100) / 100 + ' ; tangage ' + Math.round(PR_CAM.pmin) + ' a ' + Math.round(PR_CAM.pmax) + ' degres'); try { Java.loadClass('fr.atheria.emotes.Emotes').arreter(Client.player.getId()) } catch (x) {} }, { w: 20 }),
  S('qc bandage', () => { zCmd('effect clear @s minecraft:resistance'); zCmd('damage @s 6 minecraft:generic'); zCmd('item replace entity @s hotbar.3 with firstaid:bandage 4'); Client.player.getInventory().selected = 3 }, { w: 30 }),
  S('qc bandage use', () => { PR_CAM.n = 0; PR_CAM.min = 99; PR_CAM.max = -99; PR_CAM.pmin = 99; PR_CAM.pmax = -99; try { zLog('QC i bandage usage : ' + Client.gameMode.useItem(Client.player, ZH.MAIN_HAND) + ' ecran ' + prEcran()) } catch (x) { zLog('ERREUR QC bandage ' + x) } }, { w: 10, shot: 'qc_i_bandage_ecran' })
])
for (var qcb = 0; qcb < 40; qcb++) QC_ETAPES.push(S('qc bandage mesure', () => prCam(), { w: 2, shot: qcb == 20 ? 'qc_i_bandage' : undefined }))
QC_ETAPES = QC_ETAPES.concat([
  S('qc bandage bilan', () => { zLog('QC i camera pendant le bandage (' + PR_CAM.n + ' mesures) : hauteur camera - yeux de ' + Math.round(PR_CAM.min * 100) / 100 + ' a ' + Math.round(PR_CAM.max * 100) / 100 + ' ; tangage ' + Math.round(PR_CAM.pmin) + ' a ' + Math.round(PR_CAM.pmax) + ' ; ecran ' + prEcran()); Client.setScreen(null); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('clear @s firstaid:bandage') }, { w: 20 }),
  // j) le chien guide s'assoit
  S('qc chien', () => { zCmd('tag @s add bakoutoubo_rencontre'); zCmd('atheria_accueil reveil @s porte 2483.5 68 -2829.5') }, { w: 200, fin: () => { var c = apChien(); zLog('QC j chien : ' + (c ? c.getType() + ' a ' + Math.round(c.x) + ' ' + Math.round(c.z) : 'INTROUVABLE')) } }),
  S('qc chien pres', () => { var c = apChien(); if (c) zCmd('tp @s ' + (c.x + 1.5) + ' ' + c.y + ' ' + c.z) }, { w: 10 }),
  S('qc chien clic', () => { var c = apChien(); if (!c) return; ZC.prChienAvant = c.isInSittingPose ? c.isInSittingPose() : '?'; Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, c.position()); try { zLog('QC j clic droit chien : ' + Client.gameMode.interact(Client.player, c, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR QC chien ' + x) } }, { w: 60, shot: 'qc_j_chien_assis', fin: () => { var c = apChien(); zLog('QC j chien assis (client) : avant ' + ZC.prChienAvant + ', apres ' + (c && c.isInSittingPose ? c.isInSittingPose() : '?')); zCmd('zzqc chien') } }),
  // k) creatif, vol rapide sans retour en arriere
  S('qc vol depart', () => { zCmd('gamemode creative @s'); zCmd('tp @s 2483.5 200 -2832.5 0 0'); ZC.prVol = { n: 0, recul: 0, pire: 0, dist: 0 } }, { w: 10 }),
  S('qc vol envol', () => { Client.player.getAbilities().flying = true; Client.player.onUpdateAbilities(); zCmd('tp @s 2483.5 200 -2832.5 0 0') }, { w: 50, fin: () => { Client.player.getAbilities().flying = true; Client.player.onUpdateAbilities() } }),
  S('qc vol rapide', () => { ZC.prVolOn = true; ZC.prVolZ = Client.player.z; Client.player.setYRot(0); Client.player.setXRot(0); Client.options.keyUp.setDown(true); Client.options.keySprint.setDown(true) }, { w: 200, shot: 'qc_k_vol', fin: () => { ZC.prVolOn = false; Client.options.keyUp.setDown(false); Client.options.keySprint.setDown(false); var v = ZC.prVol; zLog('QC k vol rapide : ' + v.n + ' ticks, ' + Math.round(v.dist) + ' blocs, reculs ' + v.recul + ' (pire ' + Math.round(v.pire * 100) / 100 + ' bloc), position ' + zPos()) } }),
  S('qc vol fin', () => { zCmd('gamemode survival @s'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 60 }),
  // n) son en prenant l'arc en main
  S('qc arc', () => { zCmd('item replace entity @s hotbar.4 with minecraft:bow 1'); Client.player.getInventory().selected = 0 }, { w: 30 }),
  S('qc arc prise', () => { QC.filtre = null; QC.sons = true; Client.player.getInventory().selected = 4 }, { w: 40, fin: () => { QC.sons = false; zLog('QC n arc en main : ' + Client.player.getMainHandItem().getItem()) } }),
  S('qc arc fin', () => { zCmd('clear @s minecraft:bow') }, { w: 10 }),
  // p) flou : coup au torse (pas de noir), coup a la tete (noir)
  S('qc flou torse', () => { zCmd('effect clear @s'); zCmd('damagePart BODY 4') }, { w: 40, shot: 'qc_p_torse', fin: () => { zLog('QC p torse : effets client ' + qcEffets()); qcEtat('p torse') } }),
  S('qc flou soin', () => { zCmd('effect clear @s'); zCmd('effect give @s minecraft:instant_health 1 5') }, { w: 60 }),
  S('qc flou tete', () => { zCmd('damagePart HEAD 3') }, { w: 40, shot: 'qc_p_tete', fin: () => { zLog('QC p tete : effets client ' + qcEffets()); qcEtat('p tete') } }),
  S('qc flou fin', () => { zCmd('effect clear @s'); zCmd('effect give @s minecraft:instant_health 1 5'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true') }, { w: 40 }),
  // o) zone sure (hameau) : infecte a 20 blocs coupe, a 5 blocs entendu
  S('qc zone', () => { zCmd('tp @s 2407.5 66 -2759.5 0 0') }, { w: 100, fin: () => { try { zLog('QC o zone sonore : ' + ATHERIA_SONS.zone) } catch (x) { zLog('QC o zone ? ' + x) } } }),
  S('qc zone loin', () => { zCmd('summon minecraft:zombie 2407.5 66 -2779.5 {NoAI:1b,PersistenceRequired:1b,Tags:["atheria_qc"]}'); QC.filtre = /hostile|zombie/i; QC.sons = true; zLog('QC o infecte pose a 20 blocs') }, { w: 600, fin: () => { QC.sons = false; zCmd('kill @e[tag=atheria_qc]') } }),
  S('qc zone pres', () => { zCmd('summon minecraft:zombie 2407.5 66 -2764.5 {NoAI:1b,PersistenceRequired:1b,Tags:["atheria_qc"]}'); QC.sons = true; zLog('QC o infecte pose a 5 blocs') }, { w: 600, fin: () => { QC.sons = false; QC.filtre = null; zCmd('kill @e[tag=atheria_qc]') } }),
  S('qc zone fin', () => { try { zLog('QC o zone sonore a la fin : ' + ATHERIA_SONS.zone) } catch (x) {} }, { w: 5 }),
  // l) vitesse du temps : 60 s de jour, 60 s de nuit
  S('qc temps jour', () => { zCmd('time set 1000'); zCmd('zzqc etat') }, { w: 1200, fin: () => { zCmd('zzqc etat'); zLog('QC l jour : heure client ' + Client.level.getDayTime()) } }),
  S('qc temps nuit', () => { zCmd('time set 14000'); zCmd('zzqc etat') }, { w: 1200, fin: () => { zCmd('zzqc etat'); zLog('QC l nuit : heure client ' + Client.level.getDayTime()) } }),
  // q) astuce de portage sous le viseur + portage sans condition (2e joueur QCbis, hors alliance, 5 premieres heures, zone sure)
  S('qc q attente', () => { zLog('QC q attente du 2e joueur QCbis') }, { w: 20, max: 18000, until: () => qcBis() != null, fin: () => zLog('QC q 2e joueur : ' + (qcBis() ? 'present' : 'ABSENT')) }),
  S('qc q prep', () => { zCmd('tp QCbis 2407.5 66 -2759.5 0 0'); zCmd('effect clear QCbis'); zCmd('gamemode survival QCbis'); zCmd('tp @s 2407.5 66 -2756.5 180 30'); zCmd('item replace entity @s weapon.mainhand with minecraft:air'); Client.player.getInventory().selected = 5 }, { w: 60 }),
  S('qc q a terre', () => { zCmd('execute as QCbis run damagePart HEAD 20'); zCmd('execute as QCbis run damagePart BODY 30') }, { w: 80, fin: () => { zCmd('zzqc portage'); zLog('QC q QCbis : ' + qcBisEtat()) } }),
  S('qc q viser', () => { var b = qcBis(); if (b) { zCmd('tp @s ' + (b.x) + ' ' + b.y + ' ' + (b.z + 2.2) + ' 180 40') } }, { w: 30 }),
  S('qc q viser 2', () => { var b = qcBis(); if (b) Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, b.getBoundingBox().getCenter()) }, { w: 30, shot: 'qc_q_main_vide', fin: () => qcVisee('main vide') }),
  S('qc q objet', () => { zCmd('item replace entity @s hotbar.5 with minecraft:stick'); var b = qcBis(); if (b) Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, b.getBoundingBox().getCenter()) }, { w: 30, shot: 'qc_q_main_pleine', fin: () => qcVisee('baton en main') }),
  S('qc q bandage', () => { zCmd('item replace entity @s hotbar.5 with firstaid:bandage 4'); var b = qcBis(); if (b) Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, b.getBoundingBox().getCenter()) }, { w: 30, shot: 'qc_q_bandage', fin: () => qcVisee('bandage en main') }),
  S('qc q ailleurs', () => { Client.player.setYRot(0); Client.player.setXRot(0) }, { w: 20, shot: 'qc_q_ailleurs', fin: () => qcVisee('regard ailleurs') }),
  S('qc q porter', () => { zCmd('item replace entity @s hotbar.5 with minecraft:air'); var b = qcBis(); if (!b) return; Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, b.getBoundingBox().getCenter()); zKey('keyShift', true) }, { w: 10 }),
  S('qc q porter clic', () => { var b = qcBis(); if (!b) return; try { zLog('QC q clic droit accroupi sur QCbis : ' + Client.gameMode.interact(Client.player, b, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR QC q porter ' + x) } }, { w: 4, fin: () => zKey('keyShift', false) }),
  S('qc q porte', () => { zCam(3) }, { w: 60, shot: 'qc_q_porte', fin: () => { zLog('QC q apres le clic : QCbis ' + qcBisEtat() + ', moi passagers ' + Client.player.getPassengers().size()); zCmd('zzqc portage') } }),
  S('qc q marche', () => { Client.player.setYRot(180); zKey('keyUp', true) }, { w: 60, fin: () => { zKey('keyUp', false); zLog('QC q apres 3 s de marche : ' + zPos() + ', QCbis ' + qcBisEtat()) } }),
  S('qc q poser', () => { zKey('keyShift', true) }, { w: 50, fin: () => { zKey('keyShift', false); zLog('QC q apres 2,5 s accroupi : QCbis ' + qcBisEtat()); zCmd('zzqc portage') } }),
  S('qc q fin', () => { zCam(1); zCmd('effect give QCbis minecraft:instant_health 1 5'); zCmd('tp QCbis 2407.5 66 -2770.5') }, { w: 40 }),
  // r) jeu normal 10 min (message « Alleger » ne doit pas venir : lu dans le journal du client)
  S('qc normal', () => { zCmd('time set 6000'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 100 }),
  zErrer(2470.5, -2960.5, 'qc errer aller', 300),
  zErrer(2483.5, -2840.5, 'qc errer retour', 300),
  S('qc fin', () => { zCam(1); zCmd('time set 6000') }, { w: 20 })
])
// ===== 7/12 reprises ciblees du controle qualite multijoueur (c a Longoni, f blesse par First Aid, h carte op / non-op, n arc a la touche, o infectes, p flou) =====
var Q2 = { eff: {}, ents: 0 }
function q2Effets() { try { Client.player.getActiveEffects().forEach(e => { var n = ('' + e.getEffect()).replace(/.*\[|\].*/g, ''); Q2.eff[n] = Math.max(Q2.eff[n] || 0, e.getDuration()) }) } catch (x) {} }
function q2Infectes() { var l = [], p = Client.player; Client.level.entitiesForRendering().forEach(e => { try { if (('' + e.getType().toString()).indexOf('player') < 0 && e.getType().getCategory && ('' + e.getType().getCategory()) == 'MONSTER') l.push(('' + e.getType().toString()).replace(/^entity\./, '') + ' a ' + Math.round(p.distanceTo(e))) } catch (x) {} }); return l.join(', ') || 'aucun' }
function q2Hotbar(i) { try { var KM = Java.loadClass('net.minecraft.client.KeyMapping'); KM.click(Client.options.keyHotbarSlots[i].getKey()) } catch (x) { zLog('QC2 touche barre ' + x) } }
var QC2_ETAPES = [
  S('qc2 depart', () => { Client.setScreen(null); qcEcoute(); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true'); zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 120, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null, fin: () => qcEtat('qc2 depart a Longoni') }),
  // c) habitant de Longoni dans l'enceinte
  S('qc2 c liste', () => { zCmd('zzqc habitants'); var e = qcPnj(); ZC.qcPnj = e ? e.getId() : -1; zLog('QC2 c habitant le plus proche : ' + (e ? e.getType() + ' ' + (e.getCustomName() ? e.getCustomName().getString() : '-') + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) : 'AUCUN')); if (e) zCmd('tp @s ' + (e.x + 1.2) + ' ' + e.y + ' ' + e.z) }, { w: 40 }),
  S('qc2 c coup', () => { var e = Client.level.getEntity(ZC.qcPnj); if (!e) { zLog('QC2 c habitant perdu'); return } Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, e.getEyePosition()); zLog('QC2 c distance ' + Math.round(Client.player.distanceTo(e) * 10) / 10 + ', vie avant ' + e.getHealth()); Client.gameMode.attack(Client.player, e); Client.player.swing(ZH.MAIN_HAND) }, { w: 20, shot: 'qc2_c_message', fin: () => { var e = Client.level.getEntity(ZC.qcPnj); zLog('QC2 c vie apres ' + (e ? e.getHealth() : '?')) } }),
  S('qc2 c riposte', () => { zCmd('zzqc cibles') }, { w: 80, shot: 'qc2_c_riposte', fin: () => { zCmd('zzqc cibles'); qcEtat('c2 4 s apres le coup') } }),
  S('qc2 c fin', () => { zCmd('tp @s 2483.5 68 -2832.5 180 0') }, { w: 100 }),
  // f) blesse par First Aid (le /damage generique est refuse : « cible invulnerable »), stimpack 3
  S('qc2 f blesse', () => { zCmd('effect clear @s minecraft:resistance'); zCmd('damagePart BODY 6 nodebuff'); zCmd('damagePart LEFT_ARM 3 nodebuff') }, { w: 40, fin: () => qcEtat('f2 blesse') }),
  S('qc2 f stim', () => { zCmd('item replace entity @s hotbar.1 with militaristic_armor:stimpack 3'); Client.player.getInventory().selected = 1 }, { w: 30, fin: () => qcEtat('f2 stimpack en main') }),
  S('qc2 f use', () => { try { zLog('QC2 f usage : ' + Client.gameMode.useItem(Client.player, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR QC2 stim ' + x) } }, { w: 60, shot: 'qc2_f_apres', fin: () => qcEtat('f2 3 s apres') }),
  S('qc2 f use 2', () => {}, { w: 140, fin: () => qcEtat('f2 10 s apres') }),
  S('qc2 f fin', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('clear @s militaristic_armor:stimpack'); zCmd('effect give @s minecraft:instant_health 1 5') }, { w: 30 }),
  // p) flou : effets releves a chaque tick pendant 3 s
  S('qc2 p torse', () => { Q2.eff = {}; zCmd('effect clear @s'); zCmd('damagePart BODY 4') }, { w: 60, fin: () => { zLog('QC2 p torse 4 : effets vus en 3 s ' + JSON.stringify(Q2.eff)); qcEtat('p2 torse') } }),
  S('qc2 p soin', () => { zCmd('effect give @s minecraft:instant_health 1 5') }, { w: 60 }),
  S('qc2 p tete', () => { Q2.eff = {}; zCmd('damagePart HEAD 3') }, { w: 60, fin: () => { zLog('QC2 p tete 3 : effets vus en 3 s ' + JSON.stringify(Q2.eff)); qcEtat('p2 tete') } }),
  S('qc2 p soin 2', () => { zCmd('effect give @s minecraft:instant_health 1 5') }, { w: 60 }),
  S('qc2 p tete fort', () => { Q2.eff = {}; zCmd('damagePart HEAD 3.5') }, { w: 60, fin: () => { zLog('QC2 p tete 3,5 : effets vus en 3 s ' + JSON.stringify(Q2.eff)); qcEtat('p2 tete fort') } }),
  S('qc2 p fin', () => { zCmd('effect clear @s'); zCmd('effect give @s minecraft:instant_health 1 5'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true') }, { w: 60 }),
  // n) arc pris en main par la touche de la barre (comme un joueur)
  S('qc2 n prep', () => { zCmd('item replace entity @s hotbar.4 with minecraft:bow 1'); q2Hotbar(0) }, { w: 40 }),
  S('qc2 n touche', () => { QC.filtre = null; QC.sons = true; q2Hotbar(4) }, { w: 40, fin: () => { QC.sons = false; zLog('QC2 n arc en main (touche 5) : ' + Client.player.getMainHandItem().getItem() + ', emplacement ' + Client.player.getInventory().selected) } }),
  S('qc2 n molette', () => { q2Hotbar(3); }, { w: 20 }),
  S('qc2 n molette 2', () => { QC.sons = true; try { Client.player.getInventory().swapPaint(-1) } catch (x) { zLog('QC2 n molette ' + x) } }, { w: 40, fin: () => { QC.sons = false; zLog('QC2 n apres molette : ' + Client.player.getMainHandItem().getItem()) } }),
  S('qc2 n fin', () => { zCmd('clear @s minecraft:bow'); q2Hotbar(0) }, { w: 10 }),
  // h) carte : op (teleportation), puis non-op (le coordinateur RCON retire et rend l'operateur sur demande)
  S('qc2 h ouvrir', () => { zCmd('tp @s 2483.5 68 -2832.5 180 0'); prOuvrirCarte() }, { w: 100, max: 400, until: () => prCarte() != null, fin: () => zLog('QC2 h carte : ' + prEcran()) }),
  S('qc2 h clic droit', () => { var s = prCarte(); ZC.prAvant = [Math.round(Client.player.x), Math.round(Client.player.z)]; if (s) prMenuClic(s, s.width / 2 + 90, s.height / 2 + 40) }, { w: 100, shot: 'qc2_h_menu_op' }),
  S('qc2 h tp', () => { var s = prCarte(); if (s) prMenuItem(s, 2, 3) }, { w: 160, shot: 'qc2_h_apres_tp', fin: () => zLog('QC2 h teleportation (op) : avant ' + ZC.prAvant + ', maintenant ' + zPos() + ', ecran ' + prEcran()) }),
  S('qc2 h deop', () => { Client.setScreen(null); zLog('QC2 DEMANDE deop') }, { w: 40, max: 1200, until: () => !Client.player.hasPermissions(2), fin: () => zLog('QC2 h permission niveau 2 apres deop : ' + Client.player.hasPermissions(2)) }),
  S('qc2 h ouvrir 2', () => prOuvrirCarte(), { w: 100, max: 400, until: () => prCarte() != null }),
  S('qc2 h clic droit 2', () => { var s = prCarte(); if (s) prMenuClic(s, s.width / 2 + 90, s.height / 2 + 40) }, { w: 100, shot: 'qc2_h_menu_non_op' }),
  S('qc2 h tp non op', () => { ZC.prAvant = zPos(); var s = prCarte(); if (s) prMenuItem(s, 2, 3) }, { w: 100, shot: 'qc2_h_non_op_ligne3', fin: () => zLog('QC2 h clic sur la 3e ligne en non-op : avant ' + ZC.prAvant + ', maintenant ' + zPos() + ', ecran ' + prEcran()) }),
  S('qc2 h op', () => { Client.setScreen(null); zLog('QC2 DEMANDE op') }, { w: 40, max: 1200, until: () => Client.player.hasPermissions(2), fin: () => zLog('QC2 h op rendu : ' + Client.player.hasPermissions(2)) }),
  // o) zone sure du hameau : infecte a 20 blocs (coupe) puis a 5 blocs (entendu) ; presence verifiee
  S('qc2 o zone', () => { zCmd('tp @s 2407.5 66 -2759.5 0 0') }, { w: 120, fin: () => { try { zLog('QC2 o zone sonore : ' + ATHERIA_SONS.zone) } catch (x) {} } }),
  S('qc2 o loin', () => { zCmd('summon minecraft:zombie 2407.5 66 -2779.5 {NoAI:1b,PersistenceRequired:1b,Tags:["atheria_qc"]}'); QC.filtre = /hostile|zombie|dakouane|infect/i; QC.sons = true }, { w: 100, fin: () => zLog('QC2 o monstres vus : ' + q2Infectes()) }),
  S('qc2 o loin 2', () => {}, { w: 500, fin: () => { zLog('QC2 o monstres vus apres 30 s : ' + q2Infectes()); QC.sons = false; zCmd('kill @e[tag=atheria_qc]') } }),
  S('qc2 o pres', () => { zCmd('summon minecraft:zombie 2407.5 66 -2764.5 {NoAI:1b,PersistenceRequired:1b,Tags:["atheria_qc"]}'); QC.sons = true }, { w: 100, fin: () => zLog('QC2 o monstres vus : ' + q2Infectes()) }),
  S('qc2 o pres 2', () => {}, { w: 500, fin: () => { zLog('QC2 o monstres vus apres 30 s : ' + q2Infectes()); QC.sons = false; QC.filtre = null; zCmd('kill @e[tag=atheria_qc]') } }),
  S('qc2 fin', () => { zCam(1) }, { w: 20 })
]
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => { if (Client.player) q2Effets() })
// ===== 7/12 reprises 2 : vrai Longoni (dans les murs), stimpack hors zone sure, sons d'infectes hors des abords du hameau =====
var QC3_ETAPES = [
  S('qc3 depart', () => { Client.setScreen(null); qcEcoute(); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true'); zCmd('effect give @s minecraft:instant_health 1 5'); zCmd('tp @s 2462.5 66 -3019.5 180 70') }, { w: 160, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null, fin: () => qcEtat('qc3 depart dans Longoni') }),
  // a, b) bloc refuse dans le vrai Longoni
  S('qc3 a prep', () => { zCmd('item replace entity @s hotbar.0 with minecraft:oak_planks 16'); Client.player.getInventory().selected = 0; Client.player.setXRot(70) }, { w: 60, fin: () => poCompte('a3 avant') }),
  S('qc3 a pose', () => poClic(), { w: 2, fin: () => poCompte('a3 juste apres (2 ticks)') }),
  S('qc3 a msg', () => {}, { w: 10, shot: 'qc3_b_message_longoni' }),
  S('qc3 a 2s', () => {}, { w: 60, fin: () => { poCompte('a3 3 s apres'); qcEtat('a3 serveur 3 s apres') } }),
  S('qc3 a fin', () => { zCmd('clear @s minecraft:oak_planks') }, { w: 10 }),
  // c) habitant de la PAF dans les murs
  S('qc3 c liste', () => { zCmd('zzqc habitants'); var e = qcPnj(); ZC.qcPnj = e ? e.getId() : -1; zLog('QC3 c habitant le plus proche : ' + (e ? e.getType() + ' ' + (e.getCustomName() ? e.getCustomName().getString() : '-') + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) : 'AUCUN')); if (e) zCmd('tp @s ' + (e.x + 1.2) + ' ' + e.y + ' ' + e.z) }, { w: 40 }),
  S('qc3 c coup', () => { var e = Client.level.getEntity(ZC.qcPnj); if (!e) { zLog('QC3 c habitant perdu'); return } Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, e.getEyePosition()); zLog('QC3 c distance ' + Math.round(Client.player.distanceTo(e) * 10) / 10 + ', vie avant ' + e.getHealth()); Client.gameMode.attack(Client.player, e); Client.player.swing(ZH.MAIN_HAND) }, { w: 14, shot: 'qc3_c_message', fin: () => { var e = Client.level.getEntity(ZC.qcPnj); zLog('QC3 c vie apres ' + (e ? e.getHealth() : '?')) } }),
  S('qc3 c riposte', () => { zCmd('zzqc cibles') }, { w: 60, shot: 'qc3_c_riposte', fin: () => { zCmd('zzqc cibles'); qcEtat('c3 3 s apres le coup') } }),
  S('qc3 c loin', () => { zCmd('tp @s 2400.5 70 -2850.5 0 0') }, { w: 200 }),
  // f) stimpack hors de toute zone sure (2400 -2850)
  S('qc3 f blesse', () => { zCmd('effect clear @s minecraft:resistance'); zCmd('damagePart BODY 6 nodebuff'); zCmd('damagePart LEFT_ARM 3 nodebuff') }, { w: 40, fin: () => qcEtat('f3 blesse') }),
  S('qc3 f stim', () => { zCmd('item replace entity @s hotbar.1 with militaristic_armor:stimpack 3'); Client.player.getInventory().selected = 1 }, { w: 40, fin: () => qcEtat('f3 stimpack en main, recharge client ' + Client.player.getCooldowns().isOnCooldown(Client.player.getMainHandItem().getItem())) }),
  S('qc3 f use', () => { try { zLog('QC3 f usage : ' + Client.gameMode.useItem(Client.player, ZH.MAIN_HAND)) } catch (x) { zLog('ERREUR QC3 stim ' + x) } }, { w: 10, shot: 'qc3_f_message', fin: () => qcEtat('f3 0,5 s apres') }),
  S('qc3 f use b', () => {}, { w: 50, fin: () => qcEtat('f3 3 s apres') }),
  S('qc3 f use 2', () => {}, { w: 140, fin: () => qcEtat('f3 10 s apres') }),
  S('qc3 f fin', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('clear @s militaristic_armor:stimpack'); zCmd('effect give @s minecraft:instant_health 1 5') }, { w: 30 }),
  // o) zone sure du hameau : le joueur dans le hameau (refuge), un infecte hors des abords (35 blocs) ; puis temoin hors zone
  S('qc3 o zone', () => { zCmd('tp @s 2400.5 67 -2783.5 180 0') }, { w: 140, fin: () => { try { zLog('QC3 o zone sonore : ' + ATHERIA_SONS.zone) } catch (x) {} } }),
  S('qc3 o loin', () => { zCmd('summon minecraft:zombie 2400.5 70 -2820.5 {NoAI:1b,PersistenceRequired:1b,Tags:["atheria_qc"]}'); QC.filtre = /hostile|zombie|dakouane|infect/i; QC.sons = true }, { w: 100, fin: () => zLog('QC3 o monstres vus : ' + q2Infectes()) }),
  S('qc3 o loin 2', () => {}, { w: 800, fin: () => { zLog('QC3 o monstres vus apres 45 s (joueur en zone sure) : ' + q2Infectes()); QC.sons = false } }),
  S('qc3 o temoin', () => { zCmd('tp @s 2400.5 70 -2850.5 0 0'); QC.sons = true; zLog('QC3 o temoin : joueur hors zone, meme infecte') }, { w: 800, fin: () => { try { zLog('QC3 o zone sonore temoin : ' + ATHERIA_SONS.zone) } catch (x) {} zLog('QC3 o monstres vus (temoin) : ' + q2Infectes()); QC.sons = false; QC.filtre = null; zCmd('kill @e[tag=atheria_qc]') } }),
  S('qc3 fin', () => { zCam(1); zCmd('tp @s 2407.5 66 -2759.5') }, { w: 20 })
]
// ===== 7/12 reprises 3 : Longoni avec la porte ouverte (tag), filtre des cris en refuge par playsound =====
var QC4_ETAPES = [
  S('qc4 depart', () => { Client.setScreen(null); qcEcoute(); zCmd('gamemode survival @s'); zCmd('tag @s add atheria_ouvert_longoni'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true'); zCmd('tp @s 2462.5 66 -3019.5 180 70') }, { w: 200, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null, fin: () => qcEtat('qc4 depart dans Longoni') }),
  S('qc4 a prep', () => { zCmd('item replace entity @s hotbar.0 with minecraft:oak_planks 16'); Client.player.getInventory().selected = 0; Client.player.setXRot(70) }, { w: 60, fin: () => { poCompte('a4 avant'); qcEtat('a4 position avant pose') } }),
  S('qc4 a pose', () => poClic(), { w: 2, fin: () => poCompte('a4 juste apres (2 ticks)') }),
  S('qc4 a msg', () => {}, { w: 10, shot: 'qc4_b_message_longoni' }),
  S('qc4 a 3s', () => {}, { w: 100, fin: () => { poCompte('a4 3 s apres'); qcEtat('a4 serveur 3 s apres') } }),
  S('qc4 a fin', () => { zCmd('clear @s minecraft:oak_planks') }, { w: 10 }),
  S('qc4 c liste', () => { zCmd('zzqc habitants'); var e = qcPnj(); ZC.qcPnj = e ? e.getId() : -1; zLog('QC4 c habitant le plus proche : ' + (e ? e.getType() + ' ' + (e.getCustomName() ? e.getCustomName().getString() : '-') + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) : 'AUCUN')); if (e) zCmd('tp @s ' + (e.x + 1.5) + ' ' + (e.y + 0.5) + ' ' + e.z) }, { w: 80, fin: () => qcEtat('c4 apres tp') }),
  S('qc4 c coup', () => { var e = Client.level.getEntity(ZC.qcPnj); if (!e) { zLog('QC4 c habitant perdu'); return } Client.player.lookAt(Java.loadClass('net.minecraft.commands.arguments.EntityAnchorArgument$Anchor').EYES, e.getEyePosition()); zLog('QC4 c distance ' + Math.round(Client.player.distanceTo(e) * 10) / 10 + ', vie avant ' + e.getHealth()); Client.gameMode.attack(Client.player, e); Client.player.swing(ZH.MAIN_HAND) }, { w: 14, shot: 'qc4_c_message', fin: () => { var e = Client.level.getEntity(ZC.qcPnj); zLog('QC4 c vie apres ' + (e ? e.getHealth() : '?')) } }),
  S('qc4 c riposte', () => { zCmd('zzqc cibles') }, { w: 60, shot: 'qc4_c_riposte', fin: () => { zCmd('zzqc cibles'); qcEtat('c4 3 s apres le coup') } }),
  S('qc4 c fin', () => { zCmd('tag @s remove atheria_ouvert_longoni'); zCmd('tp @s 2407.5 66 -2759.5 0 0') }, { w: 200, fin: () => { try { zLog('QC4 o zone sonore : ' + ATHERIA_SONS.zone) } catch (x) {} } }),
  // o) en refuge : cri d'infecte joue fort (volume 4, porte 64 blocs) a 20 blocs puis a 5 blocs ; temoin hors zone a 20 blocs
  S('qc4 o 20', () => { QC.filtre = /zombie|hostile/i; QC.sons = true; zLog('QC4 o cri a 20 blocs en refuge'); zCmd('playsound minecraft:entity.zombie.ambient hostile @s 2427.5 66 -2759.5 4 1') }, { w: 40 }),
  S('qc4 o 5', () => { zLog('QC4 o cri a 5 blocs en refuge'); zCmd('playsound minecraft:entity.zombie.ambient hostile @s 2412.5 66 -2759.5 4 1') }, { w: 40 }),
  S('qc4 o temoin', () => { QC.sons = false; zCmd('tp @s 2400.5 70 -2850.5 0 0') }, { w: 200, fin: () => { try { zLog('QC4 o zone sonore temoin : ' + ATHERIA_SONS.zone) } catch (x) {} } }),
  S('qc4 o temoin 20', () => { QC.sons = true; zLog('QC4 o cri a 20 blocs hors zone'); zCmd('playsound minecraft:entity.zombie.ambient hostile @s 2420.5 70 -2850.5 4 1') }, { w: 40, fin: () => { QC.sons = false; QC.filtre = null } }),
  S('qc4 fin', () => { zCam(1); zCmd('tp @s 2407.5 66 -2759.5') }, { w: 20 })
]
// ===== 7/12 reprise 4 : bloc refuse dans Longoni, visee choisie sur un sol sans conteneur =====
function qc5Viser() { var lv = Client.level, p = Client.player; for (var pi = 55; pi <= 75; pi += 10) for (var y = 0; y < 360; y += 20) { p.setYRot(y); p.setXRot(pi); var hr = p.pick(4.5, 0, false); if (!hr || ('' + hr.getType()) != 'BLOCK') continue; var bp = hr.getBlockPos(); if (('' + hr.getDirection()) != 'up') continue; if (lv.getBlockEntity(bp) != null) continue; if (!lv.getBlockState(bp.above()).isAir() || !lv.getBlockState(bp.above().above()).isAir()) continue; zLog('QC5 visee choisie lacet ' + y + ' tangage ' + pi + ' sur ' + lv.getBlockState(bp).getBlock() + ' ' + bp); return true } zLog('QC5 aucune visee libre'); return false }
var QC5_ETAPES = [
  S('qc5 depart', () => { Client.setScreen(null); zCmd('gamemode survival @s'); zCmd('tag @s add atheria_ouvert_longoni'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tp @s 2477.5 66 -3020.5 0 60') }, { w: 200, max: 1300, until: () => Client.player && Client.player.isAlive() && Client.screen == null, fin: () => qcEtat('qc5 depart dans Longoni') }),
  S('qc5 a prep', () => { zCmd('item replace entity @s hotbar.0 with minecraft:oak_planks 16'); Client.player.getInventory().selected = 0 }, { w: 40, fin: () => { qc5Viser(); poCompte('a5 avant') } }),
  S('qc5 a pose', () => poClic(), { w: 2, fin: () => poCompte('a5 juste apres (2 ticks)') }),
  S('qc5 a msg', () => {}, { w: 8, shot: 'qc5_b_message_longoni' }),
  S('qc5 a 3s', () => {}, { w: 100, fin: () => { poCompte('a5 3 s apres'); qcEtat('a5 serveur 3 s apres') } }),
  S('qc5 fin', () => { zCmd('clear @s minecraft:oak_planks'); zCmd('tag @s remove atheria_ouvert_longoni'); zCmd('tp @s 2407.5 66 -2759.5') }, { w: 20 })
]
var CV_ROUTE = [[2483.5, 68, -2834.5], [2483.5, 68, -2840.5], [2483.5, 68, -2846.5], [2483.5, 68, -2852.5], [2483.5, 68, -2858.5], [2483.5, 68, -2864.5], [2483.5, 68, -2870.5]]
var CV_ETAPES = [
  S('cv attente vivant', () => { Client.setScreen(null) }, { w: 40, max: 1200, until: () => Client.player && Client.player.isAlive() && Client.screen == null }),
  // « chien etat » ne fait que lire l'etat (1.0.10) : on rejoue le reveil avec le chien pose juste derriere le joueur,
  // et le tag de Bakoutoubo fait passer l'etat a 2 (vers Longoni) a la seconde qui suit la fin du reveil (~6 s)
  S('cv depart', () => { zCmd('time set 6000'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:water_breathing infinite 0 true'); zCmd('tp @s 2483.5 68 -2832.5 180 0'); zCmd('tag @s add bakoutoubo_rencontre'); zCmd('atheria_accueil reveil @s porte 2483.5 68 -2829.5') }, { w: 200, fin: () => { var c = apChien(); zLog('CV chien au depart ' + (c ? Math.round(c.x) + ' ' + Math.round(c.z) : 'ABSENT') + ' joueur ' + zPos()) } }),
  // trois bateaux en travers de la route, devant le chien (meme collision qu'une voiture garee : entite solide que le calcul de chemin ne voit pas)
  S('cv obstacle', () => { [-1, 0, 1].forEach(dx => zCmd('summon minecraft:oak_boat ' + (2483.5 + dx * 1.4) + ' 68 -2842.5 {Tags:["atheria_essai_cv"],NoGravity:0b}')) }, { w: 60, shot: 'cv_obstacle' }),
  S('cv pnj', () => { [-2, -1, 0, 1, 2].forEach(dx => zCmd('summon minecraft:villager ' + (2483.5 + dx * 0.9) + ' 68 -2856.5 {NoAI:1b,Invulnerable:1b,Silent:1b,Tags:["atheria_essai_cv"]}')); ZC.cvSuivi = true; ZC.cvTicks = 0; ZC.cvDansTicks = 0; ZC.cvDansVu = false }, { w: 20, fin: () => zLog('CV PNJ poses : ' + cvPnjs().length + ' villageois vus par le client') })
].concat(CV_ROUTE.map((pt, i) => S('cv pas ' + i, () => { zCmd('tp @s ' + pt[0] + ' ' + pt[1] + ' ' + (pt[2] + 4) + ' 180 20'); var c = apChien(); var d = cvDans(); zLog('CV chien ' + (c ? Math.round(c.x * 10) / 10 + ' ' + Math.round(c.y) + ' ' + Math.round(c.z * 10) / 10 : 'ABSENT') + ' joueur ' + zPos()); zLog('CV dans un PNJ : ' + (d === null ? '?' : d ? 'oui' : 'non') + ' (cumul ' + (ZC.cvDansTicks || 0) + '/' + (ZC.cvTicks || 0) + ' ticks)') }, { w: 70, shot: i == 1 || i == 3 || i == 4 ? 'cv_pas_' + i : null }))).concat([
  S('cv bilan', () => { var c = apChien(); zLog('CV bilan chien ' + (c ? 'z ' + Math.round(c.z * 10) / 10 + (c.z < -2845 ? ' : PASSE au-dela des bateaux' : ' : BLOQUE avant les bateaux') : 'ABSENT')) }, { w: 20 }),
  S('cv bilan pnj', () => { ZC.cvSuivi = false; zLog('CV bilan PNJ : chevauchement ' + (ZC.cvDansTicks ? 'OUI pendant ' + ZC.cvDansTicks + ' ticks' : 'aucun') + ' sur ' + (ZC.cvTicks || 0) + ' ticks suivis') }, { w: 5 }),
  S('cv nettoyage', () => { zCmd('kill @e[type=minecraft:villager,tag=atheria_essai_cv]'); zCmd('kill @e[type=minecraft:oak_boat,tag=atheria_essai_cv]'); zCmd('kill @e[type=item,distance=..20]') }, { w: 20 })
])
// ---- touches toujours justes (Mika 6/12) : le joueur change ses touches, guide et astuces doivent suivre
function tjLier(nom, cle) { try { var IC = Java.loadClass('com.mojang.blaze3d.platform.InputConstants'); var l = Client.options.keyMappings; for (var i = 0; i < l.length; i++) if (('' + l[i].getName()) == nom) { if (ZC.tjAvant[nom] === undefined) ZC.tjAvant[nom] = '' + l[i].saveString(); l[i].setKey(IC.getKey(cle)) } Java.loadClass('net.minecraft.client.KeyMapping').resetMapping() } catch (e) { zLog('TJ lier ' + nom + ' : ' + e) } }
function tjTexte(t) { try { return '' + Java.loadClass('fr.atheria.hud.TouchesJoueur').texte(t) } catch (e) { return 'ERREUR ' + e } }
function tjBanniere(titre, texte) { var T = Java.loadClass('net.minecraft.nbt.CompoundTag'); var c = new T(); c.putString('t', 'banniere'); c.putString('genre', 'astuce'); c.putString('sur', 'Astuce'); c.putString('titre', titre); c.putString('texte', texte); Java.loadClass('fr.atheria.hud.AtheriaHud').recevoir(c) }
var TJ_BLESSURES = 'Chaque partie du corps se soigne à part. Bandages et attelles : clic droit, puis choisis la partie. [[keybinds.show_wounds]] montre tes blessures.'
var TJ_ETAPES = [
  S('tj depart', () => { Client.setScreen(null); zCam(1); ZC.tjAvant = {}; zLog('TJ pack : ' + tjTexte(TJ_BLESSURES) + ' | ' + tjTexte('Course rapide : maintiens [[key.sprint]] en avançant. S\'accrocher : maintiens [[key.parcool.hang]]. Glissade : [[key.parcool.crawl]].')) }, { w: 40 }),
  S('tj pack guide', () => { Java.loadClass('fr.atheria.monde.guide.GuideEcran').ouvrir('parkour', null) }, { w: 60, shot: 'tj_guide_pack' }),
  S('tj changer', () => { Client.setScreen(null); tjLier('keybinds.show_wounds', 'key.keyboard.y'); tjLier('key.sprint', 'key.keyboard.r'); tjLier('key.parcool.hang', 'key.mouse.4'); tjLier('key.parcool.crawl', 'key.keyboard.b'); tjLier('key.use', 'key.keyboard.e'); zLog('TJ change : ' + tjTexte(TJ_BLESSURES) + ' | ' + tjTexte('Course rapide : maintiens [[key.sprint]] en avançant. S\'accrocher : maintiens [[key.parcool.hang]]. Glissade : [[key.parcool.crawl]].')) }, { w: 30 }),
  S('tj guide parkour', () => { Java.loadClass('fr.atheria.monde.guide.GuideEcran').ouvrir('parkour', null) }, { w: 60, shot: 'tj_guide_parkour' }),
  S('tj guide touches', () => { Client.setScreen(null); Java.loadClass('fr.atheria.monde.guide.GuideEcran').ouvrir('touches', null) }, { w: 60, shot: 'tj_guide_touches' }),
  S('tj astuce', () => { Client.setScreen(null); tjBanniere('Les blessures', TJ_BLESSURES) }, { w: 70, shot: 'tj_astuce' }),
  S('tj remettre', () => { Client.setScreen(null); try { var IC = Java.loadClass('com.mojang.blaze3d.platform.InputConstants'); var l = Client.options.keyMappings; for (var i = 0; i < l.length; i++) { var n = '' + l[i].getName(); if (ZC.tjAvant[n] !== undefined) l[i].setKey(IC.getKey(ZC.tjAvant[n])) } Java.loadClass('net.minecraft.client.KeyMapping').resetMapping() } catch (e) { zLog('TJ remettre : ' + e) } zLog('TJ remis : ' + tjTexte(TJ_BLESSURES)) }, { w: 40 })
]
// ---- camera des dialogues dans les lieux etroits (retour beta 05/12, point 18) : cellule, bureau, guerites
var CD_ETAPES = [
  S('cd depart', () => { ZC.filmTout = true; zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tag @s add q_ch1_checkpoint'); zCmd('tag @s remove q_ch2_kamel'); zCmd('tag @s remove choix_ch1_passeurs'); zSp(pp => { ZC.cdTags = '' + pp.tags; zLog('CD tags avant : ' + pp.tags) }); zCmd('tag @s add acte_2'); zCmd('tag @s add choix_ch1_paf'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2359.5 67 -3049.5 180 0') }, { w: 200 })
].concat(zParler('dialogue.kamel_cellule', 2, 'cd_kamel_cellule', { x: 2361.5, y: 67, z: -3060.5, regard: 0 }))
  .concat([S('cd pause 1', () => { Client.setScreen(null) }, { w: 80 })])
  .concat(zParler('dialogue.brigadiere_kayssi', 1, 'cd_kayssi_bureau', { x: 2359.5, y: 67, z: -3053.5, regard: 180 }))
  .concat([S('cd pause 2', () => { Client.setScreen(null) }, { w: 80 })])
  .concat(zParler('dialogue.docteure_saouda', 1, 'cd_saouda_accueil', { x: 2359.5, y: 67, z: -3012.5, regard: 180 }))
  .concat([S('cd pause 3', () => { Client.setScreen(null) }, { w: 80 })])
  .concat(zParler('dialogue.brigadier_rayek', 1, 'cd_rayek_guerite', { x: 2479.5, y: 66, z: -2953.5, regard: -90 }))
  .concat([S('cd pause 4', () => { Client.setScreen(null) }, { w: 80 })])
  .concat(zParler('dialogue.bacar_b', 1, 'cd_bacar_guerite_peage', { x: 1617.5, y: 70, z: -41.5, regard: -90 }))
  .concat([S('cd pause 5', () => { Client.setScreen(null) }, { w: 80 })])
  .concat(zParler('dialogue.vinicius', 1, 'cd_vinicius_barriere', { x: 1626.5, y: 69, z: -40.5, regard: -90 }))
  .concat([S('cd fin', () => { ZC.filmTout = false; Client.setScreen(null); ['acte_2', 'choix_ch1_paf'].forEach(t => { if ((ZC.cdTags || '').indexOf(t) < 0) zCmd('tag @s remove ' + t) }); zCmd('tp @s 2359.5 67 -3049.5 180 0') }, { w: 100 })])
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
  S('protection test', () => { zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('tag @s remove q_ch1_checkpoint'); zCmd('tag @s remove q_ch1_kamel'); zCmd('effect give @s minecraft:saturation infinite 0 true') }, { w: 5 }),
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
  { ph: 'mortreco' },
  // mourir, quitter sans reapparaitre, revenir : l'ecran de mort doit s'ouvrir et son bouton Revenir doit marcher
  S('mr depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2411 67 -2752 180 0') }, { w: 100 }),
  S('mr mort', () => { ZC.mortLaisser = true; zCmd('kill @s') }, { w: 160, shot: '60_mort_avant_de_quitter' }),
  S('mr quitter', () => { zLog('sortie du monde en etant mort, sans reapparaitre ; ecran ' + Client.screen); ZC.attenteMonde = true; ZT.fait = false; ZT.n = 0; var TS = Java.loadClass('net.minecraft.client.gui.screens.TitleScreen'); Client.level.disconnect(); Client.disconnect(); Client.setScreen(new TS()) }, { w: 40 }),
  S('mr retour', () => { ZC.attenteMonde = false; ZC.mortLaisser = false; ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir'; zFilm('60_reconnexion_mort', 60); zLog('retour dans le monde : vivant ' + Client.player.isAlive() + ', vie ' + Client.player.getHealth() + ', ecran ' + ('' + Client.screen).replace(/@[0-9a-f]+$/, '')) }, { w: 60, max: 900, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('mr apres', () => { zFilmFin(); zSp(p => zLog('apres reconnexion mort : ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' vie ' + p.health)) }, { w: 80, shot: '61_apres_reconnexion_mort' }),
  { ph: 'recettes' },
  S('recettes', () => zCmd('zzbeta recettes'), { w: 200 }),
  { ph: 'conduite' },
  S('cd depart', () => { zCam(1); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2920 80 -890 90 0') }, { w: 400 }),
  S('cd route', () => zCmd('tp @s 2595 70 -2849 180 10'), { w: 400 }),  // station de Longoni (berline bleue) ; avant : 2418 68 -2840, fourgon reste coince
  S('cd releve station de Longoni', () => zcReleve('grande route de Longoni'), { w: 40 }),
  S('cd completer', () => zSp(p => { var v = zcChoisir(p); if (!v) { zLog('CONDUITE : aucune voiture avec des sieges a 300 blocs'); return } ZC.cdId = '' + v.uniqueUUID; zcCompleter(p, v) }), { w: 100 }),
  S('cd choix', () => zSp(p => { var v = zcMien(p), force = false; if (!v) { zLog('CONDUITE : aucun vehicule a 250 blocs'); return } var o = zcInfo(v); ZC.cdId = '' + v.uniqueUUID; ZC.cd0 = [v.position.x, v.position.y, v.position.z]; zLog('CONDUITE choisi : ' + o.nom + (force ? ' (INCOMPLET, aucun vehicule complet a 300 blocs)' : ' (complet)') + ' a ' + Math.round(v.position.x) + ' ' + Math.round(v.position.y) + ' ' + Math.round(v.position.z) + ' ; moteurs ' + o.moteurs + ', roues ' + o.roues + ', sieges ' + o.sieges + ', carburant ' + o.carbu + '/' + o.max + ' ' + o.fluide + ', electricite ' + v.electricPower.toFixed(1) + ', verrouille ' + v.getOrCreateVariable('locked').currentValue); p.server.getCommands().performPrefixedCommand(p.createCommandSourceStack().withPermission(4).withSuppressedOutput(), 'tp @s ' + (v.position.x + 3).toFixed(1) + ' ' + (v.position.y + 1).toFixed(1) + ' ' + v.position.z.toFixed(1)) }), { w: 160, shot: '70_vehicule_choisi' }),
  S('cd monter', () => { zFilm('70_conduite', 70); zSp(p => { var v = zcMien(p); if (!v) return; var WP = Java.loadClass('mcinterface1211.WrapperPlayer'), siege = null; v.allParts.forEach(q => { if (!siege && q instanceof ZC.jv.S) siege = q }); if (!siege) { zLog('CONDUITE : pas de siege, impossible de monter'); return } zLog('CONDUITE monter -> ' + siege.setRider(WP.getWrapperFor(p), true)) }) }, { w: 100, shot: '71_au_volant' }),
  S('cd demarrer', () => zSp(p => { var v = zcMien(p); if (!v) return; zLog('CONDUITE peut demarrer (regle du mod) : ' + v.canPlayerStartEngines(Java.loadClass('mcinterface1211.WrapperPlayer').getWrapperFor(p))); v.getOrCreateVariable('p_brake').setTo(0, true); v.getOrCreateVariable('brake').setTo(0, true); v.engines.forEach(e => { e.magnetoVar.setTo(1, true); e.electricStarterVar.setTo(1, true) }) }), { w: 80 }),
  S('cd apres demarreur', () => { zcSuivi('apres 4 s de demarreur'); zSp(p => { var v = zcMien(p); if (!v) return; v.engines.forEach(e => { e.electricStarterVar.setTo(0, true); if (!e.running) ZC.cdCale = true }) }) }, { w: 20 }),
  S('cd carburant de test', () => zSp(p => { var v = zcMien(p); if (!v) return; var e = v.engines.size() ? v.engines.get(0) : null; if (e && !e.running) { v.isCreative = true; zLog('CONDUITE : le moteur ne tourne pas avec ce que le vehicule a (carburant ' + Math.round(v.fuelTank.getFluidLevel()) + ', electricite ' + v.electricPower.toFixed(1) + ') ; pour la suite du test je passe le vehicule en mode sans carburant'); v.engines.forEach(x => { x.magnetoVar.setTo(1, true); x.electricStarterVar.setTo(1, true) }) } }), { w: 80 }),
  S('cd rouler', () => { zcSuivi('avant de rouler'); zSp(p => { var v = zcMien(p); if (!v) return; v.engines.forEach(e => { e.electricStarterVar.setTo(0, true); e.shiftUpVar.setTo(1, true) }); v.throttleVar.setTo(1, true) }) }, { w: 60 }),
  S('cd roule 3 s', () => zcSuivi('3 s de gaz'), { w: 100, mesure: true }),
  S('cd roule 8 s', () => zcSuivi('8 s de gaz'), { w: 100, mesure: true }),
  S('cd roule 13 s', () => zcSuivi('13 s de gaz'), { w: 100, mesure: true, shot: '72_en_route' }),
  S('cd freiner', () => { zcSuivi('18 s de gaz'); zSp(p => { var v = zcMien(p); if (!v) return; v.throttleVar.setTo(0, true); v.getOrCreateVariable('brake').setTo(1, true) }) }, { w: 80 }),
  S('cd arriere 1', () => { zcSuivi('apres 4 s de frein'); zSp(p => { var v = zcMien(p); if (!v) return; v.getOrCreateVariable('brake').setTo(0, true); v.engines.forEach(e => e.shiftDownVar.setTo(1, true)) }) }, { w: 30 }),
  S('cd arriere 2', () => zSp(p => { var v = zcMien(p); if (!v) return; v.engines.forEach(e => e.shiftDownVar.setTo(1, true)); v.throttleVar.setTo(1, true) }), { w: 120 }),
  S('cd arriere fin', () => { zcSuivi('6 s de marche arriere'); zSp(p => { var v = zcMien(p); if (!v) return; v.throttleVar.setTo(0, true); v.getOrCreateVariable('brake').setTo(1, true) }) }, { w: 60 }),
  S('cd descendre', () => { zcSuivi('avant de descendre'); zSp(p => { var v = zcMien(p); if (!v) return; v.getOrCreateVariable('p_brake').setTo(1, true); v.engines.forEach(e => e.magnetoVar.setTo(0, true)); v.allParts.forEach(q => { if (q.rider != null) q.removeRider() }) }) }, { w: 100, shot: '73_descendu', fin: () => { zFilmFin(); zSp(p => zLog('CONDUITE apres descente : monture ' + (p.getVehicle() ? 'oui' : 'non') + ', position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ', vie ' + p.health.toFixed(0))) } }),
  { ph: 'longue' },
  // session longue a pied, sans teleportation apres le depart : memoire et fluidite dans la duree
  S('lg remise en etat', () => { ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('lg etat', () => zSp(p => zLog('SESSION LONGUE depart : vie ' + p.health.toFixed(0) + ' position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z))), { w: 60 }),
  S('lg depart', () => { zCam(1); try { var SS = Java.loadClass('com.github.exopandora.shouldersurfing.api.client.ShoulderSurfing'), PP = Java.loadClass('com.github.exopandora.shouldersurfing.api.model.Perspective'); SS.getInstance().changePerspective(PP.FIRST_PERSON) } catch (x) { zLog('vue a l epaule non changee : ' + x) } zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true'); zCmd('effect give @s minecraft:regeneration infinite 2 true'); zCmd('time set 1000'); zCmd('weather clear'); zCmd('tp @s 2462.5 67 -3018.5 0 0') }, { w: 400, mesure: true }),
  zTour('Longoni', 45),
  S('lg bilan', () => zSp(p => zLog('SESSION LONGUE fin : position ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ', vie ' + p.health.toFixed(0) + ', tick serveur ' + (p.server.getAverageTickTimeNanos() / 1e6).toFixed(1) + ' ms')), { w: 60, shot: '80_fin_session_longue' }),
  { ph: 'jade' },
  // plantage du 04/12 18:00 : regarder un bloc qui contient un liquide (Jade demande les donnees, le mixin de Thirst casse)
  S('jd remise en etat', () => { ZC.mortVue = false; ZC.mortCliquee = false; ZC.mortEchec = false; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('jd depart', () => { zCam(1); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('tp @s 2484.5 68 -2862.5 0 0') }, { w: 200 }),
  S('jd pose reservoir', () => { zCmd('execute at @s run setblock ~ ~ ~2 create:fluid_tank'); zCmd('execute at @s run setblock ~ ~1 ~2 create:fluid_tank') }, { w: 40 }),
  S('jd regarde le reservoir', () => { var p = Client.player; p.setYRot(0); p.setXRot(10); zLog('JADE : le joueur regarde un reservoir Create pose devant lui') }, { w: 200, shot: '90_regarde_reservoir', fin: () => { var h = Client.hitResult; zLog('JADE : apres 10 s a regarder le reservoir, le jeu tourne toujours ; cible ' + (h ? h.getType() : '?') + (h && h.getBlockPos ? ' ' + Client.level.getBlockState(h.getBlockPos()).getBlock() : '')) } }),
  S('jd retire reservoir', () => { zCmd('execute at @s run setblock ~ ~ ~2 minecraft:air'); zCmd('execute at @s run setblock ~ ~1 ~2 minecraft:air') }, { w: 40 }),
  zErrer(2479, -2948, 'route vers porte de Longoni', 200),
  S('jd a la porte', () => zLog('JADE : arrive a la porte de Longoni, attente 30 s'), { w: 600, shot: '91_porte_longoni', fin: () => { var h = Client.hitResult; zLog('JADE : 30 s a la porte sans plantage ; cible ' + (h ? h.getType() : '?') + (h && h.getBlockPos ? ' ' + Client.level.getBlockState(h.getBlockPos()).getBlock() : '')) } }),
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
  { ph: 'demo' },
  // film de demonstration (avant / apres optimisation) : marche vers Longoni puis horde au hameau
  S('demo remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('demo pret', () => { zCam(1); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2486 68 -2700 180 5') }, { w: 400 }),
  S('demo film', () => zFilm('demo_arrivee_longoni', 120), { w: 40 }),
  S('demo arrivee Longoni', () => { zKey('keyUp', true); zKey('keySprint', true) }, { w: 500, mesure: true, until: () => { var p = Client.player; p.setYRot(-Math.atan2(2488 - p.x, -2931 - p.z) * 180 / Math.PI); return p.z < -2925 }, max: 1400, fin: () => zToutLacher() }),
  S('demo film fin', () => zFilmFin(), { w: 60 }),
  { ph: 'demosf' },
  S('dsf remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('dsf pret', () => { zCam(1); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2486 68 -2700 180 5') }, { w: 440 }),
  S('dsf marche 1', () => { zKey('keyUp', true); zKey('keySprint', true) }, { w: 500, mesure: true, until: () => { var p = Client.player; p.setYRot(-Math.atan2(2488 - p.x, -2931 - p.z) * 180 / Math.PI); return p.z < -2925 }, max: 1400, fin: () => zToutLacher() }),
  S('dsf retour', () => zCmd('tp @s 2486 68 -2700 180 5'), { w: 300 }),
  S('dsf marche 2', () => { zKey('keyUp', true); zKey('keySprint', true) }, { w: 500, mesure: true, until: () => { var p = Client.player; p.setYRot(-Math.atan2(2488 - p.x, -2931 - p.z) * 180 / Math.PI); return p.z < -2925 }, max: 1400, fin: () => zToutLacher() }),
  S('dsf retour 2', () => zCmd('tp @s 2486 68 -2700 180 5'), { w: 300 }),
  S('dsf marche 3', () => { zKey('keyUp', true); zKey('keySprint', true) }, { w: 500, mesure: true, until: () => { var p = Client.player; p.setYRot(-Math.atan2(2488 - p.x, -2931 - p.z) * 180 / Math.PI); return p.z < -2925 }, max: 1400, fin: () => zToutLacher() }),
  { ph: 'memlwjgl' },
  // memoire hors Java allouee par LWJGL (tampons de rendu) : qui la tient ? (jeu lance avec -Dorg.lwjgl.util.DebugAllocator=true)
  S('memoire lwjgl', () => {
    try {
      var MU = Java.loadClass('org.lwjgl.system.MemoryUtil'), AG = Java.loadClass('org.lwjgl.system.MemoryUtil$MemoryAllocationReport$Aggregate')
      var gr = {}, tot = 0, nb = 0
      MU.memReport((adresse, taille, fil, nomFil, pile) => {
        var k = ''
        if (pile) for (var i = 0; i < pile.length && i < 9; i++) { var c = '' + pile[i].getClassName() + '.' + pile[i].getMethodName(); if (/^org\.lwjgl\.|^java\.|^jdk\.|^sun\./.test(c)) continue; k += (k ? ' < ' : '') + c.replace(/^net\.minecraft\./, 'mc.').replace(/^com\.mojang\./, 'mj.') ; if (k.length > 330) break }
        k = k || '(sans pile)'
        var g = gr[k]; if (!g) g = gr[k] = { o: 0, n: 0 }
        g.o += Number(taille); g.n++; tot += Number(taille); nb++
      }, AG.GROUP_BY_STACKTRACE, false)
      zLog('LWJGL total ' + Math.round(tot / 1048576) + ' Mo en ' + nb + ' groupes')
      Object.keys(gr).sort((x, y) => gr[y].o - gr[x].o).slice(0, 45).forEach(k => zLog('LWJGL ' + Math.round(gr[k].o / 1048576) + ' Mo x' + gr[k].n + ' : ' + k))
    } catch (e) { zLog('LWJGL rapport impossible : ' + e) }
  }, { w: 60 }),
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
 .concat(zObserverPNJ('coconi_journee', -1064.5, 71, -865.5, 107, 5, 6000, 35, true))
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
  { ph: 'ab' },
  // comparaison propre du sommeil des vehicules : meme partie, meme endroit, jeu deja charge, sommeil coupe puis active, deux fois
  S('remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  S('ab Longoni', () => { zCam(1); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:saturation infinite 0 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2420 75 -3000 0 0') }, { w: 1800 }),
  S('ab A1 pose (sommeil coupe)', () => zSommeil(false), { w: 300 }),
  S('ab A1 Longoni sommeil coupe', () => {}, { w: 600, mesure: true, fin: () => zTickServeur('A1 sommeil coupe') }),
  S('ab B1 pose (sommeil actif)', () => zSommeil(true), { w: 300 }),
  S('ab B1 Longoni sommeil actif', () => {}, { w: 600, mesure: true, fin: () => zTickServeur('B1 sommeil actif') }),
  S('ab A2 pose (sommeil coupe)', () => zSommeil(false), { w: 300 }),
  S('ab A2 Longoni sommeil coupe', () => {}, { w: 600, mesure: true, fin: () => zTickServeur('A2 sommeil coupe') }),
  S('ab B2 pose (sommeil actif)', () => zSommeil(true), { w: 300 }),
  S('ab B2 Longoni sommeil actif', () => {}, { w: 600, mesure: true, fin: () => zTickServeur('B2 sommeil actif') }),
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
  // ---------- corrections du 04/12 au soir (retours de Mika sur les videos) ----------
  { ph: 'enfants' },
  S('enf remise a neuf', () => { ZC.mortVue = true; ZC.mortClic = 'revenir'; zCmd('effect clear @s'); zCmd('kill @s') }, { w: 60, max: 700, until: () => Client.screen == null && Client.player && Client.player.isAlive() }),
  // les enfants de la station des veilleurs parlent dans notre boite de dialogue (plus la boite blanche d'Easy NPC)
  S('enf depart', () => { zCam(1); Client.setScreen(null); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('effect give @s minecraft:night_vision infinite 0 true'); zCmd('tag @s add q_ch1_checkpoint'); zCmd('tag @s add q_ch1_kamel') }, { w: 40 })
]).concat(zParler('dialogue.enfant_ibou', 1, 'enfant_ibou', { x: 2128.5, y: 54, z: -2765.5, regard: 0 }))
  .concat(zParler('dialogue.enfant_sami', 1, 'enfant_sami', { x: 2133.5, y: 54, z: -2752.5, regard: 180 }))
  .concat([
  S('enf fin', () => zCmd('effect clear @s minecraft:night_vision'), { w: 20 }),
  { ph: 'vues' },
  // vue du conducteur de chaque modele (les cabines etaient pleines : mur blanc)
  S('vu depart', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2418 68 -2840 180 10'); zCmd('effect give @s minecraft:instant_health 1 10 true'); try { Client.player.getInventory().selected = 8 } catch (e) {} }, { w: 300 }),
  S('vu releve', () => zcReleve('vues'), { w: 40 })
]).concat(zVues(['fourgon', 'berline', 'pickup', 'camion', 'bus', 'ambulance'])).concat([
  { ph: 'ambu' },
  // aucune ambulance posee pres du point de test : on en pose une avec son objet, puis vue du conducteur
  S('am depart', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode creative @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2418 68 -2840 180 10'); zCmd('give @s mts:atheriavh.ambulance_blanc'); }, { w: 300 }),
  S('am viser', () => { var p = Client.player, I = p.getInventory(); for (var s = 0; s < 9; s++) if (('' + I.getItem(s).getItem()).indexOf('ambulance') >= 0) { I.selected = s; zLog('AMBU objet en main, case ' + s) } p.setXRot(35) }, { w: 40 }),
  S('am poser', () => { try { var h = Client.hitResult; zLog('AMBU vise ' + h.getType() + ' ' + h.getLocation()); var r = Client.gameMode.useItemOn(Client.player, ZH.MAIN_HAND, h); zLog('AMBU pose -> ' + r) } catch (x) { zLog('ERREUR ambu ' + x) } }, { w: 80 }),
  S('am survie', () => { zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); Client.player.setXRot(0) }, { w: 40 })
]).concat(zVues(['ambulance'])).concat([
  { ph: 'coince' },
  // endroits ou des habitants restent coinces (trace « ramene » du serveur) : photo et blocs autour
  S('co depart', () => { zCam(1); Client.setScreen(null); zCmd('gamemode spectator @s'); zCmd('time set 6000'); zCmd('weather clear') }, { w: 40 })
]).concat(zCoinces([['zaitoun', 2476, 66, -2944], ['kassim', 2531, 66, -2968], ['hadidja', 2462, 66, -2966], ['abri06', 2454, 66, -2976], ['coconi_c10', -1099, 77, -898], ['coconi_etal', -1058, 72, -898], ['coconi_c06', -1040, 70, -789], ['peage', 1645, 69, -47]])).concat([
  { ph: 'plein' },
  // autonomie d'un plein, bidon, pompe de station
  S('pl depart', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2418 68 -2840 180 10') }, { w: 300 }),
  S('pl choisir', () => zSp(p => { var v = zVehiculeNomme(p, 'fourgon') || zcChoisir(p); if (!v) { zLog('PLEIN : aucun vehicule'); return } ZC.cdId = '' + v.uniqueUUID; zcCompleter(p, v); ZC.cd0 = [v.position.x, v.position.y, v.position.z] }), { w: 100 }),
  S('pl bidon', () => { zCmd('give @s atheria:bidon_essence 2'); zSp(p => { var v = zcMien(p); if (!v) return; zLog('PLEIN reservoir avant : ' + Math.round(v.fuelTank.getFluidLevel()) + ' / ' + v.fuelTank.getMaxLevel() + ' mB ' + v.fuelTank.getFluid()); p.teleportTo(v.position.x + 2, v.position.y, v.position.z) }) }, { w: 60 }),
  S('pl bidon verse', () => { var p = Client.player, I = p.getInventory(); for (var s = 0; s < 9; s++) if (('' + I.getItem(s).getItem()).indexOf('bidon') >= 0) I.selected = s; zKey('keyUse', true) }, { w: 12, fin: () => zKey('keyUse', false) }),
  S('pl bidon lu', () => zSp(p => { var v = zcMien(p); if (v) zLog('PLEIN apres un bidon : ' + Math.round(v.fuelTank.getFluidLevel()) + ' / ' + v.fuelTank.getMaxLevel() + ' mB ' + v.fuelTank.getFluid() + ', bidons restants ' + p.inventory.countItem('atheria:bidon_essence')) }), { w: 30, shot: 'plein_bidon' }),
  S('pl plein', () => zSp(p => { var v = zcMien(p); if (!v) return; var T = Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank'); v.fuelTank.fill('gasoline', T.WILDCARD_FLUID_MOD, v.fuelTank.getMaxLevel(), true); zLog('PLEIN fait : ' + Math.round(v.fuelTank.getFluidLevel()) + ' mB') }), { w: 20 }),
  S('pl monter', () => zSp(p => { var v = zcMien(p); if (!v) return; var WP = Java.loadClass('mcinterface1211.WrapperPlayer'), siege = null; zcInfo(v); v.allParts.forEach(q => { if (!siege && q instanceof ZC.jv.S) siege = q }); if (siege) siege.setRider(WP.getWrapperFor(p), true) }), { w: 60 }),
  S('pl demarrer', () => zSp(p => { var v = zcMien(p); if (!v) return; v.getOrCreateVariable('p_brake').setTo(1, true); v.engines.forEach(e => { e.magnetoVar.setTo(1, true); e.electricStarterVar.setTo(1, true) }) }), { w: 80 }),
  S('pl ralenti', () => zSp(p => { var v = zcMien(p); if (!v) return; v.engines.forEach(e => e.electricStarterVar.setTo(0, true)); zPleinDebut(v, 'ralenti') }), { w: 600, fin: () => zSp(p => zPleinFin(zcMien(p))) }),
  S('pl a fond au point mort', () => zSp(p => { var v = zcMien(p); if (!v) return; v.throttleVar.setTo(1, true); zPleinDebut(v, 'a fond, point mort') }), { w: 600, fin: () => zSp(p => zPleinFin(zcMien(p))) }),
  S('pl route vitesse', () => { zFilm('80_plein_route', 60); zSp(p => { var v = zcMien(p); if (!v) return; v.throttleVar.setTo(0, true); v.getOrCreateVariable('p_brake').setTo(0, true); v.getOrCreateVariable('brake').setTo(0, true) }) }, { w: 50 }),
  S('pl route premiere', () => zSp(p => { var v = zcMien(p); if (!v) return; v.engines.forEach(e => e.shiftUpVar.setTo(1, true)) }), { w: 20 }),
  S('pl route', () => zSp(p => { var v = zcMien(p); if (!v) return; v.throttleVar.setTo(1, true); zPleinDebut(v, 'en roulant, a fond') }), { w: 500, shot: 'plein_route', fin: () => zSp(p => { var v = zcMien(p); zPleinFin(v); if (v) { var e = v.engines.size() ? v.engines.get(0) : null; zLog('PLEIN route : vitesse ' + (Math.round(v.velocity * 2000) / 100) + ' unites MTS/s, rapport ' + (e ? e.currentGear : '?') + ', moteur ' + (e ? e.definition.systemName + ' ' + e.definition.engine.fuelType : '?')) } }) }),
  S('pl stop', () => { zFilmFin(); zSp(p => { var v = zcMien(p); if (!v) return; v.throttleVar.setTo(0, true); v.getOrCreateVariable('brake').setTo(1, true); v.getOrCreateVariable('p_brake').setTo(1, true); v.engines.forEach(e => e.magnetoVar.setTo(0, true)); v.allParts.forEach(q => { if (q.rider != null) q.removeRider() }) }) }, { w: 60 }),
  // pompe de la station de Longoni : niveau, puis le geste du joueur (clic sur la pompe) avec le vehicule a cote
  S('pl station', () => zCmd('tp @s 2588 68 -2850'), { w: 300 }),
  S('pl pompes', () => zSp(p => zPompes(p)), { w: 60, shot: 'plein_station' }),
  S('pl pompes apres', () => zSp(p => zPompesApres(p)), { w: 200 }),
  S('pl pompes fin', () => zSp(p => zPompesApres(p)), { w: 20 }),

  { ph: 'corr' },
  S('co depart', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance infinite 4 true'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2470 67 -2925 -90 0') }, { w: 300 }),
  // texte « Porte RN1 de Longoni + glacis » : d'ou vient-il ?
  S('co textes porte', () => zSp(p => { var n = 0; p.level.getEntities().forEach(e => { var t = '' + e.type; if (/text_display|armor_stand|marker|interaction/.test(t) && e.distanceTo(p) < 120) { n++; var nb = ''; try { nb = ('' + e.nbt).substring(0, 300) } catch (x) {} zLog('TEXTE ' + t + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) + ' : ' + nb) } }); zLog('TEXTE : ' + n + ' entites de texte a 120 blocs de la porte') }), { w: 40, shot: 'co_porte' }),
  S('co porte blocs', () => zSp(p => { var BP = Java.loadClass('net.minecraft.core.BlockPos'), vus = {}; for (var x = 2478; x <= 2496; x++) for (var y = 64; y <= 76; y++) for (var z = -2950; z <= -2930; z++) { var id = '' + p.level.getBlockState(new BP(x, y, z)).getBlock().builtInRegistryHolder().key().location(); if (/gate|door|portcullis|bars|fence|create|trapdoor/.test(id)) vus[id] = (vus[id] || 0) + 1 } zLog('PORTE blocs : ' + JSON.stringify(vus)) }), { w: 20 }),
  // alerte « en l'air » : 12 s de sauts sur la route
  S('co sauts', () => { ZC.sautT = Date.now() }, { w: 20, max: 300, until: () => { zKey('keyJump', true); zKey('keyUp', true); return Date.now() - ZC.sautT > 12000 }, fin: () => { zKey('keyJump', false); zKey('keyUp', false); zLog('SAUTS : 12 s de sauts faits (une alerte « en l air » dans le journal serveur = defaut)') } }),
  // lune de sang : delai entre l'annonce et le film, puis le film
  S('co lune avant', () => { zCmd('tp @s 2470 67 -2925 -90 0'); zSp(p => p.persistentData.remove('atheria_lune_vue')) }, { w: 60 }),
  S('co lune', () => { zFilm('81_lune_sang', 60); ZC.luneT = Date.now(); zLog('LUNE commande envoyee'); zCmd('test lune sang') }, { w: 700, mesure: true, shot: 'co_lune' }),
  // la lune se voit-elle dans le ciel avec le shader ? a son lever (8 degres), a 37 degres, au zenith
  S('co ciel lever', () => { zCam(1); var p = Client.player; p.setYRot(-90); p.setXRot(-8) }, { w: 30, shot: 'co_ciel_lever' }),
  S('co ciel 15000', () => { zCmd('time set 15000'); var p = Client.player; p.setYRot(-90); p.setXRot(-37) }, { w: 60, shot: 'co_ciel_37' }),
  S('co ciel 18000', () => { zCmd('time set 18000'); var p = Client.player; p.setYRot(-90); p.setXRot(-88) }, { w: 60, shot: 'co_ciel_zenith' }),
  S('co lune fin', () => { zFilmFin(); zCmd('test lune fin'); zCmd('test jour'); zCmd('kill @e[tag=atheria_lune]') }, { w: 80 }),
  // peage paye sur une arrivee propre (aucune bande dehors)
  S('co peage approche', () => { zCmd('time set 6000'); zCmd('gamemode creative @s'); zCmd('tp @s 1590 70 -60 -90 0') }, { w: 120 }),
  S('co peage arrivee', () => { zSp(p => { var n = 0; p.level.getEntities().forEach(e => { if (e.tags.contains('atheria_coupeur') && e.distanceTo(p) < 120) { var joueur = false; e.tags.forEach(t => { if (('' + t).indexOf('atheria_coupeur_') == 0) joueur = true }); if (joueur) { e.discard(); n++ } } }); zLog('PEAGE : ' + n + ' Coupeurs d une ancienne embuscade retires avant l essai') }); zCmd('gamemode survival @s'); zSp(p => { p.persistentData.remove('atheria_coupeurs_fin'); p.persistentData.remove('atheria_laissez_passer'); p.persistentData.remove('atheria_coupeurs_dernier') }); zCmd('tp @s 1590 70 -60 -90 0'); zCmd('give @s atheria:bon_caf 64') }, { w: 200 }),
  S('co peage payer', () => { zFilm('82_peage_payer', 35); ZC.peageChoix = 'payer'; zCmd('test coupeurs') }, { w: 160, max: 500, until: () => Client.screen == null }),
  S('co peage apres', () => zSp(p => { var n = 0; p.level.getEntities().forEach(e => { if (e.tags.contains('atheria_coupeur') && e.distanceTo(p) < 40) n++ }); zLog('PEAGE paye : ' + n + ' Coupeurs a moins de 40 blocs, laissez-passer ' + (p.persistentData.getLong('atheria_laissez_passer') > Date.now())) }), { w: 200, shot: 'co_peage_paye', fin: () => zFilmFin() }),
  // refus : les tireurs doivent tirer des balles
  S('co tir', () => { zSp(p => { p.persistentData.remove('atheria_laissez_passer'); p.persistentData.remove('atheria_coupeurs_dernier') }); zFilm('83_coupeurs_balles', 45); ZC.peageChoix = 'refuser'; zCmd('test coupeurs') }, { w: 160, max: 500, until: () => Client.screen == null }),
  S('co tir suite', () => { ZC.tirT = Date.now() }, { w: 40, max: 700, until: () => { if (ZC.t % 20 == 0) { var n = { fleches: 0, balles: 0, coupeurs: 0 }; Client.level.entitiesForRendering().forEach(e => { var t = '' + e.getType(); if (/arrow/.test(t)) n.fleches++; if (/bullet/.test(t)) n.balles++; if (/easy_npc/.test(t)) n.coupeurs++ }); zLog('TIR vus : fleches ' + n.fleches + ', balles ' + n.balles + ', PNJ ' + n.coupeurs + ', vie ' + Client.player.health) } return Date.now() - ZC.tirT > 30000 }, fin: () => { zFilmFin(); zCmd('kill @e[tag=atheria_coupeur]'); zCmd('kill @e[type=minecraft:arrow]') } }),
  // corps sur l'ecran de mort : gros plan en plein jour
  S('co mort', () => { zCmd('time set 6000'); zCmd('tp @s 2440 67 -2925 90 0'); zCmd('effect clear @s') }, { w: 100 }),
  S('co mort 2', () => { zFilm('84_mort', 30); ZC.mortLaisser = true; zCmd('kill @s') }, { w: 160, shot: 'co_mort_ecran' }),
  S('co mort 3', () => { ZC.mortLaisser = false }, { w: 40, max: 400, until: () => Client.screen == null && Client.player && Client.player.isAlive(), fin: () => zFilmFin() }),
  S('co corps', () => { zCmd('gamemode spectator @s'); zCmd('tp @s 2441.5 68.2 -2923.5 150 35') }, { w: 60, shot: 'co_corps_pres' }),
  S('co corps lu', () => zSp(p => { p.level.getEntities().forEach(e => { var t = '' + e.type; if (/corpse|corps|grave|tomb/.test(t)) zLog('CORPS ' + t + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z)) }) ; zCmd('gamemode survival @s') }), { w: 40 }),
  { ph: 'beta5' },
  // retours de la beta du 05/12 : Longoni sans degat ni monstre, stimpack, boussole, bulles des PNJ
  S('b5 depart', () => { zCam(1); Client.setScreen(null); zCmd('tag @s add q_ch1_checkpoint'); zCmd('effect clear @s'); zCmd('gamemode survival @s'); zCmd('time set 6000'); zCmd('weather clear'); zCmd('tp @s 2359.5 67 -3049.5 180 0') }, { w: 200, shot: 'b5_kayssi_bulle' }),
  S('b5 kayssi nord approche', () => { Client.setScreen(null); zCmd('tp @s 2359.5 67 -3055.5 0 0') }, { w: 100 }),
  S('b5 kayssi nord vise', () => { var h = Client.hitResult, v = h ? ('' + h.getType()) : 'rien'; try { if (v == 'ENTITY') v += ' ' + h.getEntity().getType() + ' ' + h.getEntity().getName().getString() } catch (e) {} zLog('B5 PARLER kayssi nord : vise ' + v); zKey('keyUse', true) }, { w: 4, fin: () => zKey('keyUse', false) }),
  S('b5 kayssi nord dialogue', () => { ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 3500, shot: 'b5_kayssi_dialogue_nord' }),
  S('b5 kayssi nord lu', () => { zLog('B5 PARLER kayssi nord : ecran ' + (Client.screen ? ('' + Client.screen).split('@')[0] : 'aucun') + ' ; camera ' + Client.options.getCameraType()); Client.setScreen(null) }, { w: 60 }),
  S('b5 kayssi face', () => { Client.setScreen(null); zCmd('tp @s 2359.5 67 -3048.5 180 0') }, { w: 100, shot: 'b5_kayssi_face' }),
  S('b5 bug', () => { Client.setScreen(null); ZC.b5t = Date.now(); try { Client.player.connection.sendCommand('bug essai du robot : le chien ne bouge plus devant la clinique') } catch (e) { zLog('B5 BUG envoi : ' + e) } }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 3000, shot: 'b5_bug_envoye' }),
  S('b5 bug attente', () => { ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 6000 }),
  S('b5 vie avant', () => zSp(p => zLog('B5 Longoni vie avant : ' + p.getHealth().toFixed(1))), { w: 10 }),
  S('b5 chute', () => { ZC.b5t = Date.now(); zCmd('tp @s 2440 95 -3000') }, { w: 120, max: 600, until: () => Date.now() - ZC.b5t > 8000 }),
  S('b5 chute lue', () => zSp(p => zLog('B5 Longoni apres chute de ~25 blocs : vie ' + p.getHealth().toFixed(1) + ' a ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z))), { w: 10 }),
  S('b5 cactus', () => { zCmd('damage @s 4 minecraft:cactus'); zCmd('damage @s 4 minecraft:sweet_berry_bush'); zCmd('damage @s 4 minecraft:in_fire') }, { w: 30 }),
  S('b5 cactus lu', () => zSp(p => zLog('B5 Longoni apres cactus, buisson, feu : vie ' + p.getHealth().toFixed(1))), { w: 10 }),
  S('b5 monstres', () => { zCmd('time set 18000'); zCmd('summon minecraft:zombie ~3 ~ ~'); zCmd('summon minecraft:skeleton ~-3 ~ ~'); zCmd('summon spore:braiomil ~ ~ ~3'); ZC.b5t = Date.now() }, { w: 60, max: 400, until: () => Date.now() - ZC.b5t > 4000 }),
  S('b5 monstres lus', () => zSp(p => { var n = 0, l = []; p.level.getEntities().forEach(e => { var t = '' + e.type; if (/zombie|skeleton|spore:/.test(t) && e.isAlive() && e.distanceTo(p) < 40) { n++; l.push(t) } }); zLog('B5 Longoni monstres a moins de 40 blocs 3 s apres apparition : ' + n + ' ' + l.join(',')) }), { w: 10 }),
  S('b5 abords', () => zCmd('tp @s 2300 80 -2950'), { w: 120 }),
  S('b5 abords monstres', () => { zCmd('summon minecraft:zombie ~3 ~ ~') }, { w: 60 }),
  S('b5 abords lus', () => zSp(p => { var n = 0; p.level.getEntities().forEach(e => { if (/zombie/.test('' + e.type) && e.isAlive() && e.distanceTo(p) < 40) n++ }); zLog('B5 abords de Longoni : zombies a moins de 40 blocs ' + n + ' ; vie ' + p.getHealth().toFixed(1)) }), { w: 10 }),
  // stimpack : hors zone sure, blesse, on l'utilise
  S('b5 stim prepa', () => { zCmd('time set 6000'); zCmd('forceload add 2200 -2850'); ZC.b5t = Date.now() }, { w: 20, max: 300, until: () => Date.now() - ZC.b5t > 4000 }),
  S('b5 dalle', () => { zCmd('fill 2197 199 -2853 2203 199 -2847 minecraft:stone'); ZC.b5t = Date.now() }, { w: 20, max: 300, until: () => Date.now() - ZC.b5t > 1500 }),
  S('b5 sur la dalle', () => { zCmd('tp @s 2200.5 200.2 -2849.5 0 0'); ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 6000, fin: () => zSp(p => zLog('B5 sur la dalle : ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' vie ' + p.getHealth().toFixed(1))) }),
  S('b5 soin avant chute', () => { zCmd('kill @e[type=minecraft:zombie,distance=..80]'); zCmd('effect clear @s'); zCmd('effect give @s minecraft:instant_health 1 10 true'); ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 3000 }),
  S('b5 chute blessure', () => { zSp(p => zLog('B5 avant la chute : vie ' + p.getHealth().toFixed(1))); zCmd('effect clear @s'); zCmd('tp @s 2200.5 215 -2849.5'); ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 4000 }),
  S('b5 bandage', () => { zSp(p => zLog('B5 blesse par une chute de 15 blocs : vie ' + p.getHealth().toFixed(1))); zCmd('item replace entity @s hotbar.0 with firstaid:bandage 2'); var q = Client.player; q.getInventory().selected = 0; q.setXRot(-60) }, { w: 30 }),
  S('b5 bandage clic', () => { ZC.b5u = 0; ZC.b5t = Date.now(); zKey('keyUse', true) }, { w: 4, max: 200, until: () => Client.screen != null || Date.now() - ZC.b5t > 4000, fin: () => zKey('keyUse', false) }),
  S('b5 bandage ecran', () => { zKey('keyUse', false); var ec = Client.screen; zLog('B5 BANDAGE ecran ' + (ec ? ('' + ec).split('@')[0] : 'aucun')); ZC.b5t = Date.now(); if (!ec) return; try { var l = ec.children(), fait = false; for (var i = 0; i < l.size(); i++) { var c = l.get(i), t = ''; try { t = '' + c.getMessage().getString() } catch (e) { continue } var act = false; try { act = c.active && c.visible } catch (e) {} zLog('B5 BANDAGE bouton ' + i + ' « ' + t + ' » actif ' + act); if (!fait && act && /pied|jambe|foot|leg/i.test(t)) { fait = true; c.onPress(); zLog('B5 BANDAGE appui sur « ' + t + ' »') } } } catch (e) { zLog('B5 BANDAGE ecran : ' + e) } }, { w: 20, max: 400, until: () => Date.now() - ZC.b5t > 1200 }),
  S('b5 bandage tenir', () => { ZC.b5t = Date.now(); zKey('keyUse', true) }, { w: 20, max: 400, until: () => Date.now() - ZC.b5t > 1200, shot: 'b5_bandage_ecran' }),
  S('b5 bandage tenir 2', () => { ZC.b5t = Date.now() }, { w: 20, max: 400, until: () => Date.now() - ZC.b5t > 3500, fin: () => zKey('keyUse', false) }),
  S('b5 bandage attente', () => { ZC.b5t = Date.now() }, { w: 20, max: 400, until: () => Date.now() - ZC.b5t > 6000 }),
  S('b5 bandage lu', () => { var ec = Client.screen ? ('' + Client.screen).split('@')[0] : 'aucun'; zSp(p => zLog('B5 bandage tenu puis 6 s : vie ' + p.getHealth().toFixed(1) + ' ; reste x' + p.getMainHandItem().getCount() + ' ; ecran ' + ec)); Client.setScreen(null) }, { w: 20 }),
  S('b5 stim blessure', () => { zCmd('item replace entity @s hotbar.0 with militaristic_armor:stimpack 3'); Client.player.getInventory().selected = 0; Client.player.setXRot(-60) }, { w: 40 }),
  S('b5 stim avant', () => zSp(p => { ZC.b5v = p.getHealth(); zLog('B5 stimpack avant : vie ' + p.getHealth().toFixed(1) + ' main ' + p.getMainHandItem().getItem() + ' x' + p.getMainHandItem().getCount() + ' ; delai en cours ' + p.getCooldowns().isOnCooldown(p.getMainHandItem().getItem()) + ' ; en usage ' + p.isUsingItem() + ' ; ecran ' + (Client.screen ? ('' + Client.screen).split('@')[0] : 'aucun')) }), { w: 10 }),
  S('b5 stim clic', () => { zKey('keyUse', true) }, { w: 8, fin: () => zKey('keyUse', false) }),
  S('b5 stim lache', () => { zKey('keyUse', false) }, { w: 30 }),
  S('b5 stim apres', () => zSp(p => zLog('B5 stimpack apres 1,5 s : vie ' + p.getHealth().toFixed(1) + ' reste x' + p.getMainHandItem().getCount())), { w: 120 }),
  S('b5 stim clic 2', () => { zKey('keyUse', true) }, { w: 8, fin: () => zKey('keyUse', false) }),
  S('b5 stim lache 2', () => { zKey('keyUse', false); ZC.b5t = Date.now() }, { w: 20, max: 300, until: () => Date.now() - ZC.b5t > 1500, shot: 'b5_stim_2e_clic', fin: () => zSp(p => zLog('B5 stimpack apres le 2e clic : vie ' + p.getHealth().toFixed(1) + ' reste x' + p.getMainHandItem().getCount())) }),
  S('b5 stim apres 2', () => zSp(p => zLog('B5 stimpack apres 8 s : vie ' + p.getHealth().toFixed(1) + ' reste x' + p.getMainHandItem().getCount())), { w: 10 }),
  // objets : chacun en main, clic droit tenu, on lit ce qui a change (une seule blessure legere au debut : a force de coups le joueur tombait a terre et plus rien ne s'utilisait)
  S('b5 objets prepa', () => { zCmd('effect clear @s'); zCmd('effect give @s minecraft:instant_health 1 10 true') }, { w: 40 }),
  S('b5 fusee sol', () => { Client.setScreen(null); zCmd('item replace entity @s hotbar.0 with atheria:fusee_eclairante 3'); var q = Client.player; q.getInventory().selected = 0; q.setXRot(70); ZC.b5t = Date.now() }, { w: 30, max: 300, until: () => Date.now() - ZC.b5t > 1500 }),
  S('b5 fusee sol clic', () => { var h = Client.hitResult; ZC.b5h = h ? ('' + h.getType()) : 'rien'; zKey('keyUse', true) }, { w: 4, fin: () => zKey('keyUse', false) }),
  S('b5 fusee sol lu', () => { zKey('keyUse', false); ZC.b5t = Date.now() }, { w: 30, max: 300, until: () => Date.now() - ZC.b5t > 2500, shot: 'b5_fusee_sol', fin: () => zSp(p => { var x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z); zLog('B5 FUSEE sol [vise ' + ZC.b5h + '] : reste x' + p.getMainHandItem().getCount() + ' ; bloc tete ' + p.level.getBlock(x, y + 1, z).id + ' ; bloc pieds ' + p.level.getBlock(x, y, z).id + ' a ' + x + ' ' + y + ' ' + z) }) }),
  S('b5 objets blessure', () => { zCmd('effect give @s minecraft:hunger 2 60 true') }, { w: 60 }),
].concat([].concat.apply([], ['atheria:masque_artisanal', 'atheria:filtre', 'atheria:photo_famille', 'atheria:puff_1'].map(x => [x, 30]).map(o => [].concat.apply([], [['ciel', -60]].map(v => [
  S('b5 objet ' + o[0] + ' ' + v[0], () => { Client.setScreen(null); zKey('keyUse', false); zCmd('item replace entity @s hotbar.0 with ' + o[0] + ' 1'); var q = Client.player; q.getInventory().selected = 0; q.setXRot(v[1]) }, { w: 30 }),
  S('b5 objet avant', () => { ZC.b5u = 0; var h = Client.hitResult, vise = h ? ('' + h.getType()) : 'rien'; try { if (vise == 'BLOCK') vise += ' ' + Client.level.getBlockState(h.getBlockPos()).getBlock() } catch (e) {} ZC.b5h = vise; zSp(p => { ZC.b5o = { n: p.getMainHandItem().getCount(), i: '' + p.getMainHandItem().getItem(), v: p.getHealth(), f: p.getFoodData().getFoodLevel(), e: p.getActiveEffects().size() } }) }, { w: 6 }),
  S('b5 objet clic', () => zKey('keyUse', true), { w: 4, max: o[1], until: () => { if (Client.player.isUsingItem()) ZC.b5u++; return false }, fin: () => zKey('keyUse', false) }),
  S('b5 objet apres', () => { zKey('keyUse', false); var ec = Client.screen ? ('' + Client.screen).split('@')[0] : 'aucun'; zSp(p => { var m = p.getMainHandItem(), b = ZC.b5o || {}; zLog('B5 OBJET ' + o[0] + ' [' + v[0] + ', vise ' + ZC.b5h + '] : ' + b.i + ' x' + b.n + ' -> ' + m.getItem() + ' x' + m.getCount() + ' ; vie ' + (b.v || 0).toFixed(1) + ' -> ' + p.getHealth().toFixed(1) + ' ; faim ' + b.f + ' -> ' + p.getFoodData().getFoodLevel() + ' ; effets ' + b.e + ' -> ' + p.getActiveEffects().size() + ' ; ticks en usage ' + ZC.b5u + ' ; ecran ' + ec) }) }, { w: 20, shot: 'b5_obj_' + o[0].split(':')[1] }),
  S('b5 objet ferme', () => Client.setScreen(null), { w: 10 })
]))))).concat([
  // boussole et bulles : au hameau devant Bakoutoubo, puis a la porte RN1
  S('b5 hameau', () => { zCmd('tp @s 2408.5 67 -2762.5 -90 0') }, { w: 200, shot: 'b5_hameau_boussole' }),
  S('b5 hameau dos', () => { var p = Client.player; p.setYRot(p.getYRot() + 180) }, { w: 40, shot: 'b5_hameau_boussole_dos' }),
  S('b5 bakou approche', () => { Client.setScreen(null); zCmd('tp @s 2411.5 67 -2762.5 -90 0') }, { w: 100 }),
  S('b5 bakou vise', () => { var h = Client.hitResult, v = h ? ('' + h.getType()) : 'rien'; try { if (v == 'ENTITY') v += ' ' + h.getEntity().getType() + ' ' + h.getEntity().getName().getString() } catch (e) {} zLog('B5 PARLER bakou : vise ' + v); zKey('keyUse', true) }, { w: 4, fin: () => zKey('keyUse', false) }),
  S('b5 bakou dialogue', () => { ZC.b5t = Date.now() }, { w: 40, max: 400, until: () => Date.now() - ZC.b5t > 3500, shot: 'b5_bakou_dialogue' }),
  S('b5 bakou lu', () => { zLog('B5 PARLER bakou : ecran ' + (Client.screen ? ('' + Client.screen).split('@')[0] : 'aucun') + ' ; camera ' + Client.options.getCameraType()); Client.setScreen(null) }, { w: 60 }),
  S('b5 porte', () => { zCmd('tp @s 2472 67 -2953.5 -90 0') }, { w: 200, shot: 'b5_porte_rayek_bulle' }),
  S('b5 carte', () => { Client.setScreen(null); try { Java.loadClass('fr.atheria.hud.AtheriaHud').demoCarte(0.6) } catch (e) { zLog('B5 carte : ' + e) } }, { w: 320, shot: 'b5_carte_zoom_max' }),
  S('b5 carte 2', () => { Client.setScreen(null); try { Java.loadClass('fr.atheria.hud.AtheriaHud').demoCarte(0.3) } catch (e) { zLog('B5 carte : ' + e) } }, { w: 120, shot: 'b5_carte_zoom_moyen' }),
  S('b5 carte fin', () => Client.setScreen(null), { w: 20 }),
  S('b5 menage', () => { zCmd('fill 2197 199 -2853 2203 199 -2847 minecraft:air'); zCmd('forceload remove 2200 -2850') }, { w: 40 }),
  S('b5 fps', () => zLog('B5 limite FPS : ' + Client.options.framerateLimit().get() + ' ; vsync ' + Client.options.enableVsync().get()), { w: 10 }),
  { ph: 'parkour' }]).concat(PK_ETAPES).concat([
  { ph: 'repere' },
  // guidage sans texte : losange de l etape dans le paysage, bulle ambre du PNJ de l etape (HUD 1.1.10)
  S('rp objectif', () => { zCam(1); Client.setScreen(null); zCmd('effect clear @s'); zCmd('time set 6000'); zCmd('weather clear'); try { Java.loadClass('fr.atheria.hud.AtheriaHud').demoObjectif('Longoni', 'Parle au brigadier Rayek', 2480, -2954, 'Brigadier Rayek, porte nord'); zLog('RP objectif de demonstration pose') } catch (e) { zLog('RP ERREUR ' + e) } zCmd('tp @s 2520.5 66 -2953.5 90 0') }, { w: 240, shot: 'rp_route_40m' }),
  S('rp cote', () => { var p = Client.player; p.setYRot(60) }, { w: 60, shot: 'rp_route_regard_de_cote' }),
  S('rp dos', () => { var p = Client.player; p.setYRot(-90) }, { w: 60, shot: 'rp_route_de_dos' }),
  S('rp ville', () => { zCmd('tp @s 2420.5 67 -3000.5 -52.5 0') }, { w: 240, shot: 'rp_ville_a_travers_les_murs' }),
  S('rp hameau', () => { zCmd('tp @s 2408.5 67 -2762.5 -159.4 0') }, { w: 240, shot: 'rp_hameau_200m' }),
  S('rp pres', () => { zCmd('tp @s 2470.5 66 -2953.5 -90 0') }, { w: 240, shot: 'rp_rayek_bulle_ambre' }),
  S('rp nuit', () => { zCmd('time set 18500'); zCmd('tp @s 2520.5 66 -2953.5 90 0') }, { w: 240, shot: 'rp_route_nuit' }),
  S('rp fin', () => { zCmd('time set 6000') }, { w: 20 }),
  { ph: 'pause' }]).concat(PA_ETAPES).concat([
  { ph: 'apparence' }]).concat(AP_ETAPES).concat([
  { ph: 'pose' }]).concat(PO_ETAPES).concat([
  { ph: 'pr89' }]).concat(PR_ETAPES).concat([
  { ph: 'qc' }]).concat(QC_ETAPES).concat([
  { ph: 'qc2' }]).concat(QC2_ETAPES).concat([
  { ph: 'qc3' }]).concat(QC3_ETAPES).concat([
  { ph: 'qc4' }]).concat(QC4_ETAPES).concat([
  { ph: 'qc5' }]).concat(QC5_ETAPES).concat([
  { ph: 'chienvoiture' }]).concat(CV_ETAPES).concat([
  { ph: 'touches' }]).concat(TJ_ETAPES).concat([
  { ph: 'camdlg' }]).concat(CD_ETAPES).concat([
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
]))

var zPh = 'arrivee', ETAPES_F = []
ETAPES.forEach(e => { if (e.ph) { zPh = e.ph; return } if (typeof BETA_PHASES == 'undefined' || BETA_PHASES.indexOf(zPh) >= 0 || e.n == 'fin') ETAPES_F.push(e) })
ETAPES = ETAPES_F
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  // ne jamais capturer ni déplacer la souris de Mika (6/12 : le curseur sautait au centre à chaque écran fermé) : le jeu se croit
  // toujours en arrière-plan, donc il ne capture plus la souris et ne recentre plus le curseur ; libération en dernier recours
  try { if (Client.isWindowActive()) Client.setWindowActive(false); var zmh = Client.mouseHandler; if (zmh.isMouseGrabbed()) zmh.releaseMouse() } catch (zex) {}
  if (ZC.fini || !Client.player || !Client.level || (!zSrv() && !(typeof BETA_SERVEUR != 'undefined' && BETA_SERVEUR))) return
  if (Date.now() - ZC.coeurT > 10000) { ZC.coeurT = Date.now(); zLog('coeur etape ' + (ZC.i >= 0 && ETAPES[ZC.i] ? ETAPES[ZC.i].n : 'attente') + ' ' + zPos() + ' memoire ' + zMem() + ' i/s ' + Client.getFps()) }
  try { zGererEcran() } catch (x) { zLog('ERREUR ecran ' + x) }
  if (ZC.i < 0) {
    ZC.pret++
    if (ZC.pret < 60) return
    if (ZC.pret < 900 && (!Client.player.isAlive() || Client.screen != null)) return
    Client.options.pauseOnLostFocus = false
    ZC.i = 0; ZC.t = 0; ZC.frames = []
  }
  if (ZC.b5pause && Date.now() - ZC.b5pause < 2500) return
  var e = ETAPES[ZC.i]
  if (!e) { ZC.fini = true; zLog('FIN'); return }
  try {
    if (ZC.t == 0) { zLog('etape ' + ZC.i + ' ' + e.n); ZC.frames = []; e.a() }
    ZC.t++
    if (ZC.cvSuivi) cvSuivre()
    var fini = ZC.t >= e.w && (!e.until || e.until())
    if (!fini && e.max && ZC.t >= e.max) { zLog('DELAI DEPASSE etape ' + e.n + ' (' + Math.round(e.max / 20) + ' s)'); zShot('delai_' + ZC.i); fini = true }
    if (!fini) return
    if (e.shot) { zShot(e.shot); if (/^b5/.test(e.n)) ZC.b5pause = Date.now() }
    if (e.mesure) zStats(e.n)
    if (e.fin) e.fin()
  } catch (x) { zLog('ERREUR etape ' + e.n + ' : ' + x) ; zToutLacher() }
  ZC.i++; ZC.t = 0
})

// secours : si le jeu reste a l'ecran titre (relance sans --world), on ouvre le monde de test
var ZT = { n: 0, fait: false }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  if (ZC.attenteMonde && !Client.level && Date.now() - ZC.coeurT > 10000) { ZC.coeurT = Date.now(); console.info('[BETA] coeur attente du monde, ecran ' + ('' + Client.screen).replace(/@[0-9a-f]+$/, '')) }
  if (ZT.fait || Client.level) return
  var sc = Client.screen
  if (sc && ('' + sc).indexOf('TitleScreen') >= 0) {
    ZT.n++
    if (typeof BETA_SERVEUR != 'undefined' && BETA_SERVEUR && ZT.n == 100) { ZT.fait = true; console.info('[BETAINFO] connexion au serveur local ' + BETA_SERVEUR); try { var CS = Java.loadClass('net.minecraft.client.gui.screens.ConnectScreen'), SA = Java.loadClass('net.minecraft.client.multiplayer.resolver.ServerAddress'), SD = Java.loadClass('net.minecraft.client.multiplayer.ServerData'), ST = Java.loadClass('net.minecraft.client.multiplayer.ServerData$Type'); var sd = new SD('QC local', BETA_SERVEUR, ST.OTHER); CS.startConnecting(sc, Client, SA.parseString(BETA_SERVEUR), sd, false, null) } catch (x) { console.info('[BETAINFO] ERREUR connexion ' + x) } return }
    if (typeof BETA_SERVEUR != 'undefined' && BETA_SERVEUR) return
    if (ZT.n == 300) { ZT.fait = true; console.info('[BETAINFO] ecran titre sans monde depuis 15 s : ouverture de beta-test'); try { Client.createWorldOpenFlows().openWorld('beta-test', () => {}) } catch (x) { console.info('[BETAINFO] ERREUR ouverture monde ' + x) } }
  }
})
