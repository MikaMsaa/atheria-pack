// POV (18/12) : copie de zz_captures_teaser-video5.js + gui 'pov' (HUD annule, main et arme visibles), actions TacZ calees sur l'image (trajet.actions [{i,f}]), souffle de camera.
// Vidéo teaser v5 (13/12, après « Steve, monstres, papillons en accéléré ») : mode 'horloge' = mod atheria_horloge (horloge factice du jeu : serveur intégré, ticks, interpolation, temps GLFW des animations) qui avance d'exactement 1/(60*sous) s à chaque capture -> tout tourne à vitesse réelle dans la vidéo quelle que soit la lenteur du rendu ; temps shader = images rendues (pack _teaser, frameCounter/120 avec sous 2). Vidéo teaser v4 (13/12 après « Steve glitch, monstres saccadés, voitures qui clignotent ») : mode 'rythme' = /tick rate 1 (monde qui tourne vraiment, entités interpolées) + captures CADENCÉES sur l'horloge réelle (1 image vidéo = 1/(3*taux) s réelle, donc monde, emotes, particules, véhicules à vitesse exacte) + pack shader _teaser20 (temps shader = temps réel / 20). Vidéo teaser v3 (13/12, après « eau en accéléré ») : monde au ralenti par /tick rate 1 (au lieu de gel + pas) = entités et emotes à vitesse ~réelle dans la vidéo avec 2 sous-images ; temps du shader = images rendues (pack Complementary _teaser, uniform frameTimeTeaser = frameCounter/120). Vidéo teaser v2 (13/12, après « saccadé ») : caméra posée côté client à chaque image RENDUE (NativeEvents RenderFrameEvent$Post), positions précédentes = actuelles (aucune interpolation), capture seulement après le rendu de la pose, sous-images pour flou de bouger (sous/obturateur), courbe via + lissage doux. Vidéo teaser (13/12) : + "trajet" = caméra déplacée image par image (monde gelé par /tick freeze, 1 tick avancé toutes les 3 images), une capture par image. Passe 5 (affiches teasing) : + emote du mod atheria_emotes jouée sur le héros (PNJ easy_npc le plus proche) avant la photo, + rafale de photos. Passe 4 : fov par prise, journal des entités tag aff. Captures des écrans de chargement (temporaire, PC, avec Distant Horizons). INERTE sans le fichier kubejs/capt/cmd.json : lit kubejs/capt/cmd.json, place la caméra, attend le chargement, capture.
var CAPT = { n: -1, etat: 'attente', t: 0, init: false, tick: 0, cmd: null, k: 0 }
function captEmote(c) {
  try {
    var nom = '' + c.get('emote'), best = null, bd = 9999, it = Client.level.entitiesForRendering().iterator()
    while (it.hasNext()) { var en = it.next(); if (('' + en.getType().toString()).indexOf('easy_npc') < 0) continue; var d = en.distanceTo(Client.player); if (d < bd) { bd = d; best = en } }
    if (best == null) { console.info('[CAPT] emote ' + nom + ' : aucun PNJ'); return }
    var ok = Java.loadClass('fr.atheria.emotes.Emotes').jouer(best.getId(), nom, Number(c.get('emote_duree') || 4000))
    console.info('[CAPT] emote ' + nom + ' sur ' + best.getId() + ' a ' + Math.round(bd) + ' blocs : ' + ok)
  } catch (e) { console.info('[CAPT] emote erreur ' + e) }
}
function captCmd(c) {
  var srv = Client.getSingleplayerServer(); if (!srv) return
  srv.execute(() => { srv.getCommands().performPrefixedCommand(srv.createCommandSourceStack().withSuppressedOutput(), c) })
}
// commandes dont la sortie doit apparaitre dans le journal : lancees au nom du joueur, niveau 4
function captCmdVu(c) {
  var srv = Client.getSingleplayerServer(); if (!srv) return
  srv.execute(() => { var sp = srv.getPlayerList().getPlayers().get(0); console.info('[CAPT] cmd joueur ' + c); srv.getCommands().performPrefixedCommand(sp.createCommandSourceStack().withPermission(4), c) })
}
function captPret(x, z, R) {
  var cs = Client.level.getChunkSource(), cx = Math.floor(x) >> 4, cz = Math.floor(z) >> 4
  for (var dx = -R; dx <= R; dx++) for (var dz = -R; dz <= R; dz++) if (!cs.hasChunk(cx + dx, cz + dz)) return false
  return true
}
ClientEvents.tick(event => {
  if (CAPT.etat == 'titre') {
    CAPT.t++
    if (CAPT.t % 60 == 0 && CAPT.t <= 1200) console.info('[CAPT] fps menu ' + Client.getFps())
    if (CAPT.t == 300 || CAPT.t == 360) {
      var Ecran0 = Java.loadClass('net.minecraft.client.Screenshot')
      Ecran0.grab(Client.gameDirectory, 'capt_menu_' + CAPT.t + '.png', Client.getMainRenderTarget(), msg => {})
      console.info('[CAPT] fini ' + CAPT.n + ' menu')
    }
    return
  }
  if (!Client.player || !Client.level || !Client.getSingleplayerServer()) return
  CAPT.tick++
  if (!CAPT.init) {
    if (CAPT.tick % 100 != 1) return
    var f = null
    try { f = JsonIO.read('kubejs/capt/cmd.json') } catch (e) { f = null }
    if (f == null) { CAPT.tick = 0; return }
    if (CAPT.tick < 200) return
    var nom = Client.player.getGameProfile().getName()
    ;['gamemode spectator ' + nom, 'gamerule doDaylightCycle false', 'gamerule doWeatherCycle false', 'weather clear', 'gamerule doMobSpawning false'].forEach(c => captCmd(c))
    Client.options.pauseOnLostFocus = false
    CAPT.init = true
    console.info('[CAPT] pret')
  }
  if (CAPT.tick % 20 == 0 && CAPT.etat == 'attente') {
    var c = null
    try { c = JsonIO.read('kubejs/capt/cmd.json') } catch (e) { c = null }
    if (c != null && c.get('n') != null && c.get('id') != null && Number(c.get('n')) != CAPT.n) {
      CAPT.n = Number(c.get('n')); CAPT.cmd = c
      if (c.get('stop') != null) { Client.stop(); return }
      if (c.get('titre') != null) {
        Client.options.hideGui = false
        Client.level.disconnect()
        Client.disconnect()
        var Titre = Java.loadClass('net.minecraft.client.gui.screens.TitleScreen')
        Client.setScreen(new Titre())
        CAPT.etat = 'titre'; CAPT.t = 0
        return
      }
      var nom = Client.player.getGameProfile().getName()
      var srv = Client.getSingleplayerServer(), temps = Number(c.get('temps') || 6000)
      if (c.get('temps') != null) srv.execute(() => { srv.overworld().setDayTime(temps) })
      captCmd('weather ' + (c.get('meteo') || 'clear'))
      if (c.get('x') != null) captCmd('tp ' + nom + ' ' + c.get('x') + ' ' + c.get('y') + ' ' + c.get('z') + ' ' + c.get('yaw') + ' ' + c.get('pitch'))
      CAPT_POV = ('' + c.get('gui')) == 'pov'; Client.options.hideGui = !CAPT_POV && ('' + c.get('gui')) != 'true'
      if (c.get('fov') != null) { try { Client.options.fov().set(Java.loadClass('java.lang.Integer').valueOf(Math.round(Number(c.get('fov'))))) } catch (e) { console.info('[CAPT] fov erreur ' + e) } }
      captCmd('gamemode ' + (c.get('mode') || (CAPT_POV ? 'creative' : 'spectator')) + ' ' + nom)
      var Cam = Java.loadClass('net.minecraft.client.CameraType')
      Client.options.setCameraType(('' + c.get('tiers')) == 'face' ? Cam.THIRD_PERSON_FRONT : c.get('tiers') != null ? Cam.THIRD_PERSON_BACK : Cam.FIRST_PERSON)
      // PC : l'ecran titre s'affiche par-dessus le monde (lancement direct) ; on le ferme
      if (Client.screen != null && ('' + c.get('gui')) != 'true') { console.info('[CAPT] ecran ferme ' + Client.screen); Client.setScreen(null) }
      CAPT.etat = 'charge'; CAPT.t = 0
      console.info('[CAPT] cmd ' + CAPT.n + ' ' + c.get('id'))
    }
  }
  if (CAPT.etat == 'film') {
    // v2 : la caméra est posée côté client à chaque image rendue (RenderFrameEvent), plus de tp serveur ni de tick client
    if (Client.screen != null) Client.setScreen(null)
    return
  }
  if (CAPT.etat == 'charge') {
    CAPT.t++
    var c = CAPT.cmd
    var px = c.get('x') != null ? Number(c.get('x')) : Client.player.getX(), pz = c.get('z') != null ? Number(c.get('z')) : Client.player.getZ()
    if (CAPT.t > 40 && captPret(px, pz, 6)) { CAPT.etat = 'pose'; CAPT.t = 0 }
    if (CAPT.t > 2400) { CAPT.etat = 'pose'; CAPT.t = 0; console.info('[CAPT] chargement incomplet') }
  } else if (CAPT.etat == 'pose') {
    CAPT.t++
    // passe 5b : un écran d'avis du pack (« Quand tu tombes ») s'ouvrait par-dessus toutes les prises -> fermé à chaque tick ; toasts vidés (vignettes de capture)
    if (Client.screen != null && ('' + CAPT.cmd.get('gui')) != 'true') { if (CAPT.t % 40 == 1) console.info('[CAPT] ecran ferme ' + Client.screen); captAvis(); Client.setScreen(null) }
    try { Client.getToasts().clear() } catch (e) {}
    if (CAPT.t % 10 == 1 && CAPT.cmd.get('temps') != null) { var sv = Client.getSingleplayerServer(), tp = Number(CAPT.cmd.get('temps')); sv.execute(() => { sv.overworld().setDayTime(tp) }) }
    if (CAPT.t == 5) {
      // commandes de la prise (mobs, blocs) une fois les chunks chargés
      var cmds = CAPT.cmd.get('cmds'), moi = Client.player.getGameProfile().getName()
      if (cmds != null) for (var i = 0; i < cmds.size(); i++) { var cc = ('' + cmds.get(i)).replace('@moi', moi); if (cc.indexOf('atheria_accueil') == 0) captCmdVu(cc); else captCmd(cc) }
    }
    if (CAPT.t == 20 && ('' + CAPT.cmd.get('utiliser')) == 'true') {
      var Main = Java.loadClass('net.minecraft.world.InteractionHand')
      Client.gameMode.useItem(Client.player, Main.MAIN_HAND)
    }
    var att = Number(CAPT.cmd.get('attente') || 300), raf = Number(CAPT.cmd.get('rafale') || 1), pas = Number(CAPT.cmd.get('rafale_pas') || 14)
    if (CAPT.cmd.get('emote') != null && CAPT.t == Math.max(30, att - Number(CAPT.cmd.get('emote_avance') || 160))) captEmote(CAPT.cmd)
    if (CAPT.t >= att && CAPT.t < att + raf * pas && (CAPT.t - att) % pas == 0) {
      var Ecr = Java.loadClass('net.minecraft.client.Screenshot'), kk = (CAPT.t - att) / pas
      if (kk < raf - 1) { Ecr.grab(Client.gameDirectory, 'capt_' + CAPT.cmd.get('id') + '_r' + kk + '.png', Client.getMainRenderTarget(), msg => {}); console.info('[CAPT] rafale ' + CAPT.cmd.get('id') + ' ' + kk) }
    }
    if (CAPT.cmd.get('trajet') != null && CAPT.t >= att) { CAPT.etat = 'film'; CAPT.t = 0; CAPT.f = -8; CAPT.t0 = Date.now(); CAPT.mode = '' + (CAPT.cmd.get('trajet').get('monde') || 'lent'); if (CAPT.mode == 'gel') captCmd('tick freeze'); else if (CAPT.mode == 'lent') captCmd('tick rate ' + (CAPT.cmd.get('trajet').get('taux') || 1)); if (CAPT.mode == 'horloge') { CAPT.h = { i: 0, pose: false, H: Java.loadClass('fr.atheria.horloge.Horloge') }; CAPT.h.H.activer(); console.info('[CAPT] horloge activee') } if (CAPT.mode == 'rythme') { captCmd('tick rate ' + (CAPT.cmd.get('trajet').get('taux') || 1)); CAPT.r = { i: 0, pose: false, t0: (Date.now() / 1000) + 1.5, retard: 0, somme: 0, rendus: 0 } } console.info('[CAPT] film debut ' + CAPT.cmd.get('id')); return }
    if (CAPT.t >= att + (raf - 1) * pas) {
      var Ecran = Java.loadClass('net.minecraft.client.Screenshot')
      var id = '' + CAPT.cmd.get('id')
      if (id.indexOf('pc_t') == 0) { var lst = [], it = Client.level.entitiesForRendering().iterator(); while (it.hasNext()) { var en = it.next(); if (en.distanceTo(Client.player) < 60) lst.push('' + en.getType().toString() + '@' + Math.round(en.getX()) + ',' + Math.round(en.getY()) + ',' + Math.round(en.getZ())) } console.info('[CAPT] entites ' + id + ' joueur ' + Client.player.blockPosition() + ' : ' + lst.join(' ')) ; console.info('[CAPT] ecran ' + id + ' ' + Client.screen) }
      try { var lst2 = {}, it2 = Client.getSingleplayerServer().overworld().getAllEntities().iterator(); while (it2.hasNext()) { var e2 = it2.next(); if (e2.getTags && e2.getTags().contains('aff')) { var k2 = '' + e2.getType().toString(); lst2[k2] = (lst2[k2] || 0) + 1 } } console.info('[CAPT] entites aff ' + id + ' ' + JSON.stringify(lst2) + ' fov ' + Client.options.fov().get() + ' fps ' + Client.getFps()) } catch (e) { console.info('[CAPT] entites erreur ' + e) }
      Ecran.grab(Client.gameDirectory, 'capt_' + id + (raf > 1 ? '_r' + (raf - 1) : '') + '.png', Client.getMainRenderTarget(), msg => {})
      console.info('[CAPT] fini ' + CAPT.n + ' ' + id)
      CAPT.etat = 'attente'
    }
  }
})

// ---- v2 : film synchronisé sur le rendu ----
var CAPT_V3 = null
function captPoint(tr, u) {
  var de = tr.get('de'), a = tr.get('a'), via = tr.get('via'), L = tr.get('lissage') != null ? Number(tr.get('lissage')) : 0.7
  var e = (1 - L) * u + L * (0.5 - 0.5 * Math.cos(Math.PI * u)), q = []
  for (var i = 0; i < 5; i++) {
    var p0 = Number(de.get(i)), p2 = Number(a.get(i))
    if (via != null && i < 3) { var p1 = Number(via.get(i)); q.push((1 - e) * (1 - e) * p0 + 2 * (1 - e) * e * p1 + e * e * p2) }
    else q.push(p0 + (p2 - p0) * e)
  }
  return q
}
var CAPT_ERR = {}
function captEssai(nom, fn) { try { fn() } catch (e) { if (!CAPT_ERR[nom]) { CAPT_ERR[nom] = 1; console.info('[CAPT] poser ' + nom + ' erreur ' + e) } } }
function captPoser(q) {
  var p = Client.player
  captEssai('vitesse', () => p.setDeltaMovement(Java.loadClass('net.minecraft.world.phys.Vec3').ZERO))
  captEssai('pos', () => p.setPos(q[0], q[1], q[2]))
  captEssai('pos_o', () => { p.xo = q[0]; p.yo = q[1]; p.zo = q[2] })
  captEssai('pos_old', () => { p.xOld = q[0]; p.yOld = q[1]; p.zOld = q[2] })
  captEssai('rot', () => { p.setYRot(q[3]); p.setXRot(q[4]) })
  captEssai('rot_o', () => { p.yRotO = q[3]; p.xRotO = q[4] })
  captEssai('tete', () => { p.setYHeadRot(q[3]); p.yHeadRotO = q[3] })
}
function captFilmImage() {
  if (CAPT.etat != 'film' || Client.player == null) return
  if (CAPT.mode == 'rythme') { captRythme(); return }
  if (CAPT.mode == 'horloge') { captHorloge(); return }
  var tr = CAPT.cmd.get('trajet'), N = Number(tr.get('images')), S = Math.max(1, Number(tr.get('sous') || 1)), ob = tr.get('obturateur') != null ? Number(tr.get('obturateur')) : 0.5
  var M = N * S, f = CAPT.f, idf = '' + CAPT.cmd.get('id')
  if (f > 0 && f - 1 < M) { var nm = '' + (f - 1); while (nm.length < 5) nm = '0' + nm; Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'vid_' + idf + '_' + nm + '.png', Client.getMainRenderTarget(), msg => {}) }
  if (f >= M) {
    if (CAPT.mode == 'gel') captCmd('tick unfreeze'); else if (CAPT.mode == 'lent') captCmd('tick rate 20')
    var spf = (Date.now() - CAPT.t0) / 1000 / N; console.info('[CAPT] film vitesse monde ' + idf + ' x' + (3 * Number(tr.get('taux') || 1) * spf).toFixed(2) + ' (' + spf.toFixed(3) + ' s reelles par image)')
    console.info('[CAPT] film sous vid_' + idf + ' ' + S)
    console.info('[CAPT] film fin ' + idf + ' ' + N + ' images x ' + S + ' sous en ' + Math.round((Date.now() - CAPT.t0) / 1000) + ' s fps ' + Client.getFps())
    console.info('[CAPT] fini ' + CAPT.n + ' ' + idf); CAPT.etat = 'attente'; return
  }
  var k = 0, j = 0, tf = 0
  if (f >= 0) { k = Math.floor(f / S); j = f % S; tf = k + (S > 1 ? (j / (S - 1) - 0.5) * ob : 0) }
  tf = Math.max(0, Math.min(N - 1, tf))
  captPoser(captPoint(tr, N > 1 ? tf / (N - 1) : 0))
  var tk = Number(tr.get('tick') || 3); if (CAPT.mode == 'gel' && f >= 0 && tk > 0 && j == 0 && k % tk == 0) captCmd('tick step 1')
  CAPT.f++
}
var CAPT_PRE = 0
var CAPT_POV = false
// avis First Aid : valide par son bouton comme un joueur (sinon il se rouvre a chaque tick)
function captAvis() { try { if (('' + Client.screen).indexOf('KnockdownNoticeScreen') >= 0) { Client.screen.children().get(0).onPress(); console.info('[CAPT] avis First Aid valide') } } catch (e) { console.info('[CAPT] avis erreur ' + e) } }
try {
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderNameTagEvent', ev => { if (CAPT_POV) ev.setCanRender(Java.loadClass('net.neoforged.neoforge.common.util.TriState').FALSE) })
  console.info('[CAPT] pov : noms masques')
} catch (e) { console.info('[CAPT] pov : noms IMPOSSIBLE ' + e) }
function captTacz() { return Java.loadClass('com.tacz.guns.api.client.gameplay.IClientPlayerGunOperator').fromLocalPlayer(Client.player) }
function captActions(tr, i, S) {
  var l = tr.get('actions'); if (l == null) return
  for (var a = 0; a < l.size(); a++) {
    var x = l.get(a); if (Math.round(Number(x.get('i')) * S) != i) continue
    var f = '' + x.get('f')
    try {
      var op = captTacz(), res = ''
      if (f == 'reload') op.reload(); else if (f == 'inspect') op.inspect(); else if (f == 'shoot') res = op.shoot(); else if (f == 'bolt') op.bolt()
      else if (f == 'aim') op.aim(true); else if (f == 'noaim') op.aim(false); else if (f == 'melee') op.melee(); else if (f == 'cmd') captCmd(('' + x.get('c')).replace('@moi', Client.player.getGameProfile().getName()))
      console.info('[CAPT] action ' + f + ' image ' + (i / S) + ' ' + res)
    } catch (e) { console.info('[CAPT] action ' + f + ' ERREUR ' + e) }
  }
}
function captSouffle(tr, q, t) {
  var s = tr.get('souffle') != null ? Number(tr.get('souffle')) : 0; if (!s) return q
  q[1] += s * 0.012 * Math.sin(t * 1.7); q[0] += s * 0.006 * Math.sin(t * 0.9 + 1)
  q[3] += s * (0.35 * Math.sin(t * 0.8) + 0.15 * Math.sin(t * 2.1 + 2)); q[4] += s * (0.28 * Math.sin(t * 1.7 + 0.6) + 0.1 * Math.sin(t * 2.9))
  return q
}
function captHorloge() {
  var R = CAPT.h, tr = CAPT.cmd.get('trajet'), N = Number(tr.get('images')), S = Math.max(1, Number(tr.get('sous') || 1)), ob = tr.get('obturateur') != null ? Number(tr.get('obturateur')) : 0.5
  var M = N * S, idf = '' + CAPT.cmd.get('id')
  function tfi(i) { var k = Math.floor(i / S), j = i % S; return k + (S > 1 ? j / S * ob : 0) }
  if (R.pose) {
    var nm = '' + R.i; while (nm.length < 5) nm = '0' + nm
    Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'vid_' + idf + '_' + nm + '.png', Client.getMainRenderTarget(), msg => {})
    var dt = (R.i + 1 < M) ? (tfi(R.i + 1) - tfi(R.i)) : 1
    R.i++; R.pose = false
    R.H.avancer(Math.round(dt * 1e9 / 60))
    if (CAPT_POV) captActions(tr, R.i, S)
  }
  if (R.i >= M) {
    R.H.desactiver()
    console.info('[CAPT] film sous vid_' + idf + ' ' + S)
    console.info('[CAPT] film horloge ' + idf + ' temps factice ' + R.H.secondesFaussesEcoulees().toFixed(3) + ' s pour ' + (N / 60).toFixed(3) + ' s de video')
    console.info('[CAPT] film fin ' + idf + ' ' + N + ' images x ' + S + ' sous en ' + Math.round((Date.now() - CAPT.t0) / 1000) + ' s fps ' + Client.getFps())
    console.info('[CAPT] fini ' + CAPT.n + ' ' + idf); CAPT.etat = 'attente'; return
  }
  if (!R.pose) { var t = tfi(R.i); captPoser(captSouffle(tr, captPoint(tr, N > 1 ? Math.min(N - 1, t) / (N - 1) : 0), t / 60)); R.pose = true }
}
function captRythme() {
  var R = CAPT.r, tr = CAPT.cmd.get('trajet'), N = Number(tr.get('images')), S = Math.max(1, Number(tr.get('sous') || 1)), ob = tr.get('obturateur') != null ? Number(tr.get('obturateur')) : 0.5
  var taux = Number(tr.get('taux') || 1), Tf = 1 / (3 * taux), M = N * S, idf = '' + CAPT.cmd.get('id')
  R.rendus++
  function tfi(i) { var k = Math.floor(i / S), j = i % S; return k + (S > 1 ? j / S * ob : 0) }
  if (R.pose && R.i < M && CAPT_PRE >= R.t0 + tfi(R.i) * Tf) {
    var nm = '' + R.i; while (nm.length < 5) nm = '0' + nm
    Java.loadClass('net.minecraft.client.Screenshot').grab(Client.gameDirectory, 'vid_' + idf + '_' + nm + '.png', Client.getMainRenderTarget(), msg => {})
    var rt = CAPT_PRE - (R.t0 + tfi(R.i) * Tf); R.somme += rt; if (rt > R.retard) R.retard = rt
    R.i++; R.pose = false
  }
  if (R.i >= M) {
    captCmd('tick rate 20')
    console.info('[CAPT] film sous vid_' + idf + ' ' + S)
    console.info('[CAPT] film rythme ' + idf + ' retard max ' + R.retard.toFixed(3) + ' s moyen ' + (R.somme / M).toFixed(3) + ' s (periode ' + (Tf / S).toFixed(3) + ' s) rendus ' + R.rendus + ' pour ' + M + ' captures')
    console.info('[CAPT] film fin ' + idf + ' ' + N + ' images x ' + S + ' sous en ' + Math.round((Date.now() - CAPT.t0) / 1000) + ' s fps ' + Client.getFps())
    console.info('[CAPT] fini ' + CAPT.n + ' ' + idf); CAPT.etat = 'attente'; return
  }
  if (!R.pose) { var t = tfi(R.i); captPoser(captPoint(tr, N > 1 ? Math.min(N - 1, t) / (N - 1) : 0)); R.pose = true }
}
try {
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Pre', ev => { CAPT_PRE = (Date.now() / 1000); if (CAPT_POV) Client.options.hideGui = false })
  console.info('[CAPT] rythme : Pre branche')
} catch (e) { console.info('[CAPT] rythme : Pre IMPOSSIBLE ' + e) }
try {
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Post', ev => { try { captFilmImage() } catch (e) { console.info('[CAPT] film erreur ' + e); CAPT.etat = 'attente' } })
  console.info('[CAPT] film v2 branche sur le rendu')
} catch (e) {
  try { NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderFrameEvent$Post'), ev => { try { captFilmImage() } catch (e2) { console.info('[CAPT] film erreur ' + e2); CAPT.etat = 'attente' } }); console.info('[CAPT] film v2 branche sur le rendu (classe)') }
  catch (e3) { console.info('[CAPT] film v2 IMPOSSIBLE ' + e + ' / ' + e3) }
}
try {
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderGuiEvent$Pre', ev => { if (CAPT_POV) { ev.setCanceled(true); Client.options.hideGui = true } })
  console.info('[CAPT] pov : HUD branche')
} catch (e) { console.info('[CAPT] pov : HUD IMPOSSIBLE ' + e) }
