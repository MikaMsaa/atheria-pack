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
var CAPT_AIM = false          // TacZ annule la visee a chaque tick si la fenetre n'a pas le focus (elle reste en arriere-plan) : redonnee avant chaque tick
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
      if (f == 'slot') { Client.player.getInventory().selected = Number(x.get('n')) } else if (f == 'course') Client.player.setSprinting(true); else if (f == 'reload') op.reload(); else if (f == 'inspect') op.inspect(); else if (f == 'shoot') res = op.shoot(); else if (f == 'bolt') op.bolt()
      else if (f == 'aim') { CAPT_AIM = true; Client.player.setSprinting(false); op.aim(true) } else if (f == 'noaim') { CAPT_AIM = false; op.aim(false) } else if (f == 'melee') op.melee(); else if (f == 'mts') captMts('' + x.get('op'), x); else if (f == 'js') res = '' + eval('' + x.get('c')); else if (f == 'cmdj') Client.player.connection.sendCommand('' + x.get('c')); else if (f == 'cmd') captCmd(('' + x.get('c')).replace('@moi', Client.player.getGameProfile().getName()))
      if (f == 'shoot' && ('' + res) == 'SUCCESS') CAPT_TIRS.push({ i: i / S, f: Number(x.get('force') || 1) })
      if (f == 'shoot' && x.get('z') != null && ('' + res) == 'SUCCESS' && CAPT_Z) { var zz = CAPT_Z.l[Number(x.get('z'))], pj = Client.player, zp = captCles(zz.K, i / S), ddx = zp[0] - pj.getX(), ddz = zp[2] - pj.getZ(), dh = Math.sqrt(ddx * ddx + ddz * ddz), ey = Math.atan2(-ddx, ddz) * 180 / Math.PI - pj.getYRot(); ey = ((ey + 540) % 360 + 360) % 360 - 180; res += ' visee ' + captTacz().getClientAimingProgress(1).toFixed(2) + ' z' + x.get('z') + ' dist ' + dh.toFixed(2) + ' ecart lateral ' + (Math.tan(ey * Math.PI / 180) * dh).toFixed(3) + ' hauteur ' + (pj.getY() + 1.62 - Math.tan(pj.getXRot() * Math.PI / 180) * dh - zp[1]).toFixed(2) }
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

// ---- v3 (test 2) : camera nerveuse par cles + zombies chorégraphies, positions fixees a chaque tick (client + serveur) ----
var CAPT_ROLL = 0, CAPT_Z = null, CAPT_TIRS = []
function captCles(K, t) {                                   // Hermite (pentes finies) ; K = [[i, v0, v1, ...], ...]
  var n = K.size(), g = (a, b) => Number(K.get(a).get(b)), D = K.get(0).size() - 1, out = []
  if (t <= g(0, 0)) { for (var d = 1; d <= D; d++) out.push(g(0, d)); return out }
  if (t >= g(n - 1, 0)) { for (var d1 = 1; d1 <= D; d1++) out.push(g(n - 1, d1)); return out }
  var k = 0; while (k < n - 2 && t >= g(k + 1, 0)) k++
  var t0 = g(k, 0), t1 = g(k + 1, 0), h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u
  for (var e = 1; e <= D; e++) {
    var p0 = g(k, e), p1 = g(k + 1, e), m0 = k > 0 ? (p1 - g(k - 1, e)) / (t1 - g(k - 1, 0)) : (p1 - p0) / h, m1 = k < n - 2 ? (g(k + 2, e) - p0) / (g(k + 2, 0) - t0) : (p1 - p0) / h
    out.push((2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * h * m1)
  }
  return out
}
function captBruit(t, g) { return Math.sin(t * 7.3 + g) * 0.5 + Math.sin(t * 12.7 + g * 2.1) * 0.3 + Math.sin(t * 21.1 + g * 3.7) * 0.2 }
function captVise(tr, t) {                                  // 0 = hanche, 1 = visee ; rampes de 12 images
  var V = tr.get('vise'), w = 0; if (V == null) return 0
  for (var i = 0; i < V.size(); i++) { var a = Number(V.get(i).get(0)), b = Number(V.get(i).get(1)), u = Math.max(0, Math.min(1, Math.min((t - a) / 12, (b - t) / 12))); w = Math.max(w, u * u * (3 - 2 * u)) }
  return w
}
function captCamera(tr, t) {                                // t en images ; rend [x,y,z,lacet,tangage,roulis]
  var K = tr.get('cles'), q = captCles(K, t), C = CAPT.cam, s = t / 60
  if (!C) { C = CAPT.cam = []; var N = Number(tr.get('images')), dist = 0, av = captCles(K, 0); for (var i = 0; i <= N; i++) { var b = captCles(K, i); dist += Math.sqrt((b[0] - av[0]) * (b[0] - av[0]) + (b[2] - av[2]) * (b[2] - av[2])); C.push(dist); av = b } }
  var i0 = Math.max(0, Math.min(C.length - 2, Math.floor(t))), di = C[i0] + (C[i0 + 1] - C[i0]) * (t - i0), lo = Math.max(0, i0 - 5), hi = Math.min(C.length - 1, i0 + 6), v = (C[hi] - C[lo]) / (hi - lo) * 60
  var wv = captVise(tr, t), kv = 1 - 0.55 * wv
  var am = kv * Math.min(1.2, v / 5.5), ph = Math.PI * di / 1.55                          // tete : un pas tous les 1,55 bloc
  q[1] += am * 0.075 * (Math.abs(Math.sin(ph)) - 0.6); q[4] += am * 0.9 * Math.cos(2 * ph); q[3] += am * 0.8 * Math.sin(ph); q[5] += am * 1.3 * Math.sin(ph)
  var qa = captCles(K, t - 7)                                                        // l'arme a du poids : balancement de course + retard dans les rotations
  captEssai('poids', () => { var p = Client.player; if (!CAPT.bob) { CAPT.bob = true; Client.options.bobView().set(true) }
    p.walkDist = p.walkDistO = di * 0.65; p.bob = p.oBob = Math.min(0.22, v * 0.04) * (1 - 0.8 * wv)
    var ly = Math.max(-75, Math.min(75, (q[3] - qa[3]) * 1.6)) * (1 - 0.72 * wv), lx = Math.max(-60, Math.min(60, (q[4] - qa[4]) * 2.2)) * (1 - 0.72 * wv); p.yBob = p.yBobO = q[3] - ly; p.xBob = p.xBobO = q[4] - lx })
  var te = Number(tr.get('tension') || 1), pr = CAPT_Z ? Math.max(0, Math.min(1, 1 - (CAPT_Z.proche - 1) / 4)) : 0, tb = 0.25 * te + 0.75 * pr
  q[1] += te * 0.014 * Math.sin(s * 5.2); q[4] += te * 0.45 * Math.sin(s * 5.2 + 0.5)                                  // souffle rapide
  tb *= kv; q[3] += tb * 0.55 * captBruit(s, 1); q[4] += tb * 0.45 * captBruit(s, 5); q[5] += tb * 0.5 * captBruit(s, 9)         // tremblement
  for (var j = 0; j < CAPT_TIRS.length; j++) {                                                                       // recul de chaque tir reel
    var T = CAPT_TIRS[j], a = (t - T.i) / 60; if (a < 0 || a > 0.6) continue
    var m = T.f * (a < 0.025 ? a / 0.025 : Math.exp(-(a - 0.025) / 0.085)), sg = (j % 2 ? 1 : -1)
    q[4] -= 2.1 * m; q[3] += sg * 0.7 * m; q[5] += sg * 1.5 * m
  }
  var ch = tr.get('chocs'); if (ch != null) for (var c = 0; c < ch.size(); c++) {                                    // coups recus : [image, force]
    var b0 = (t - Number(ch.get(c).get(0))) / 60, f0 = Number(ch.get(c).get(1)); if (b0 < 0 || b0 > 1.2) continue
    var w = f0 * Math.exp(-b0 / 0.22) * Math.sin(b0 * 34); q[3] += 5 * w; q[4] += 4 * w; q[5] += 7 * w
  }
  return q
}
function captZPrepare(tr) {
  CAPT_Z = null; CAPT_TIRS = []; CAPT.cam = null; var L = tr.get('zombies'); if (L == null) return
  var Z = { l: [], proche: 99, tick: 0 }, it = Client.getSingleplayerServer().overworld().getAllEntities().iterator()
  while (it.hasNext()) { var e = it.next(); if (!e || !e.getTags) continue; for (var k = 0; k < L.size(); k++) if (e.getTags().contains('z' + k)) Z.l[k] = { s: e, c: Client.level.getEntity(e.getId()), K: L.get(k).get('cles'), mort: -1 } }
  CAPT_Z = Z; var n = 0; for (var m = 0; m < L.size(); m++) if (Z.l[m] && Z.l[m].c) { n++; captZPose(Z.l[m], 0, true) }
  console.info('[CAPT] zombies chorégraphies ' + n + ' / ' + L.size())
}
function captZPose(z, t, net) {
  var q = captCles(z.K, t), a = captCles(z.K, t - 2), dx = q[0] - a[0], dz = q[2] - a[2], c = z.c
  if (dx * dx + dz * dz > 0.0004) z.yaw = Math.atan2(-dx, dz) * 180 / Math.PI
  var rg = CAPT.cmd.get('trajet').get('regarde')
  if (rg != null && dx * dx + dz * dz < 0.006) { var ux = Client.player.getX() - q[0], uz = Client.player.getZ() - q[2]; if (ux * ux + uz * uz < Number(rg) * Number(rg)) { var yv = Math.atan2(-ux, uz) * 180 / Math.PI, y0 = z.yaw == null ? yv : z.yaw; z.yaw = y0 + Math.max(-14, Math.min(14, ((yv - y0) % 360 + 540) % 360 - 180)) } }
  if (z.yaw == null) z.yaw = -90
  if (net) { c.setPos(q[0], q[1], q[2]); c.xo = c.xOld = q[0]; c.yo = c.yOld = q[1]; c.zo = c.zOld = q[2]; c.setYRot(z.yaw); c.yRotO = z.yaw; c.yBodyRot = c.yBodyRotO = z.yaw; c.yHeadRot = c.yHeadRotO = z.yaw }
  else { c.lerpTo(q[0], q[1], q[2], z.yaw, 0, 1); c.lerpHeadTo(z.yaw, 1) }
  c.setAggressive(true)
  var sv = z.s; Client.getSingleplayerServer().execute(() => { sv.setPos(q[0], q[1], q[2]); sv.setYRot(z.yaw); sv.yBodyRot = z.yaw; sv.yHeadRot = z.yaw; sv.setAggressive(true) })
  return q
}
function captCorps(sv) { Client.getSingleplayerServer().execute(() => { if (sv.deathTime > 15) sv.deathTime = 15 }) }          // le corps reste au sol : ni bouffee blanche ni disparition
function captZTick() {                                      // avant chaque tick client : cible = position dans 3 images (interpolation vanilla)
  if (CAPT_Z == null || CAPT.etat != 'film' || CAPT.h == null) return
  var tr = CAPT.cmd.get('trajet'), t = CAPT.h.i / Math.max(1, Number(tr.get('sous') || 1)), p = Client.player, pm = 99, L = tr.get('zombies'); captVoiture()
  for (var k = 0; k < CAPT_Z.l.length; k++) {
    var z = CAPT_Z.l[k]; if (!z || !z.c || z.c.isRemoved()) continue
    if (z.mort < 0 && (z.c.isDeadOrDying() || z.s.isDeadOrDying())) { z.mort = t; var v = captCles(z.K, t), w = captCles(z.K, t - 3); z.p = v; z.v = [(v[0] - w[0]) * -0.5, 0, (v[2] - w[2]) * 0.5]; if (tr.get('recul') != null) { var rx = v[0] - p.getX(), rz = v[2] - p.getZ(), rn = Math.sqrt(rx * rx + rz * rz) + 0.01, rr = Number(tr.get('recul')); z.v = [rx / rn * rr, 0.2, rz / rn * rr] }; console.info('[CAPT] zombie ' + k + ' tue image ' + t) }
    if (z.mort >= 0) { if (z.c.deathTime > 16) z.c.deathTime = 16; captCorps(z.s); z.p[0] += z.v[0]; z.p[2] += z.v[2]; var zd = z.drag || 0.75; z.v[0] *= zd; z.v[2] *= zd; if (z.spin) z.yaw += z.spin * zd; z.v[1] -= 0.08; z.p[1] = Math.max(Number(tr.get('sol') || 72), z.p[1] + z.v[1]); captHors(z); if (z.cache) { z.c.setPos(z.p[0], -60, z.p[2]); z.c.yo = z.c.yOld = -60; z.c.lerpTo(z.p[0], -60, z.p[2], z.yaw, 0, 1); continue } z.c.lerpTo(z.p[0], z.p[1], z.p[2], z.yaw, 0, 1); continue }
    if (captChoc(z, k, t, L)) continue
    var q = captZPose(z, t + 3, false), d = Math.sqrt((q[0] - p.getX()) * (q[0] - p.getX()) + (q[2] - p.getZ()) * (q[2] - p.getZ())); if (d < pm) pm = d
  }
  CAPT_Z.proche += (pm - CAPT_Z.proche) * 0.4
}
try { NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Pre', ev => { if (CAPT_AIM && CAPT.etat == 'film') captEssai('visee', () => { Client.player.setSprinting(false); captTacz().aim(true) }); try { captPhysTick() } catch (e) { if (!CAPT_ERR.ph) { CAPT_ERR.ph = 1; console.info('[CAPT] physique erreur ' + e) } } try { captZTick() } catch (e) { if (!CAPT_ERR.zt) { CAPT_ERR.zt = 1; console.info('[CAPT] zombies erreur ' + e) } } }); console.info('[CAPT] zombies : tick branche') } catch (e) { console.info('[CAPT] zombies IMPOSSIBLE ' + e) }
try { NativeEvents.onEvent('net.neoforged.neoforge.client.event.ViewportEvent$ComputeCameraAngles', ev => { if (CAPT_POV && CAPT_ROLL != 0) ev.setRoll(ev.getRoll() + CAPT_ROLL) }); console.info('[CAPT] roulis branche') } catch (e) { console.info('[CAPT] roulis IMPOSSIBLE ' + e) }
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
    R.H.desactiver(); CAPT_AIM = false; captPhysFin(); try { captTacz().aim(false) } catch (e) {} CAPT_ROLL = 0; CAPT_Z = null
    console.info('[CAPT] film sous vid_' + idf + ' ' + S)
    console.info('[CAPT] film horloge ' + idf + ' temps factice ' + R.H.secondesFaussesEcoulees().toFixed(3) + ' s pour ' + (N / 60).toFixed(3) + ' s de video')
    console.info('[CAPT] film fin ' + idf + ' ' + N + ' images x ' + S + ' sous en ' + Math.round((Date.now() - CAPT.t0) / 1000) + ' s fps ' + Client.getFps())
    console.info('[CAPT] fini ' + CAPT.n + ' ' + idf); CAPT.etat = 'attente'; return
  }
  if (!R.pose) { var t = tfi(R.i); if (tr.get('phys') != null) { if (!R.pret) { R.pret = true; captPhysPrepare(tr) } R.t = Math.min(N - 1, t); captPhysVue(tr, R.t, 1) } else if (tr.get('cles') != null) { if (R.i == 0 && !R.pret) { R.pret = true; captZPrepare(tr) } R.t = Math.min(N - 1, t); var qc = captCamera(tr, R.t); CAPT_ROLL = qc[5]; captPoser(qc) } else captPoser(captSouffle(tr, captPoint(tr, N > 1 ? Math.min(N - 1, t) / (N - 1) : 0), t / 60)); R.pose = true }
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
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderFrameEvent$Pre', ev => { CAPT_PRE = (Date.now() / 1000); if (CAPT_POV) Client.options.hideGui = false
    // les ticks du jeu passent entre ma pose et le rendu et deplacaient la camera (1 image sur 3 ou 6) : pose refaite juste avant le rendu
    if (CAPT.etat == 'film' && CAPT.mode == 'horloge' && CAPT.h && CAPT.h.pose && CAPT.h.t != null) captEssai('repose', () => { var trp = CAPT.cmd.get('trajet'); if (trp.get('phys') != null) { var ptv = ev.getPartialTick().getGameTimeDeltaPartialTick(false); captPhysVue(trp, CAPT.h.t, ptv); captEpaule(trp, CAPT.h.t, ptv); return } var qr = captCamera(CAPT.cmd.get('trajet'), CAPT.h.t); CAPT_ROLL = qr[5]; captPoser(qr) }) })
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

// ---- v4 (19/12) : 'phys' = le joueur est bouge par le jeu (touches ParCool ou vehicule MTS), je ne pose que le regard ----
var CAPT_PH = null, CAPT_CAR = null
function captMap(n) {
  var o = Client.options, v = { w: o.keyUp, s: o.keyDown, a: o.keyLeft, d: o.keyRight, jump: o.keyJump, shift: o.keyShift, sprint: o.keySprint }
  if (v[n]) return v[n]
  var l = o.keyMappings; for (var i = 0; i < l.length; i++) if (('' + l[i].getName()) == n || ('' + l[i].getName()) == 'key.parcool.' + n) return l[i]
  console.info('[CAPT] touche inconnue ' + n); return null
}
CAPT.noms = ['FAST_RUN', 'VAULT', 'SLIDE', 'HORIZONTAL_WALL_RUN', 'WALL_JUMP', 'WALL_RUN', 'HANG_ON', 'CLIMB_UP', 'TRICK_JUMP', 'BREAKFALL', 'DIVE', 'CRAWL', 'DODGE', 'LONG_JUMP', 'CHARGE_JUMP', 'SLIDE_DOWN']
function captFait() { var r = [], pk = Java.loadClass('com.alrex.parcool.common.Parkourability').get(Client.player), PA = Java.loadClass('com.alrex.parcool.common.action.ParCoolActions'); for (var i = 0; i < CAPT.noms.length; i++) { try { if (pk.get(PA[CAPT.noms[i]]).isDoing()) r.push(CAPT.noms[i]) } catch (e) { if (!CAPT_ERR['f' + i]) { CAPT_ERR['f' + i] = 1; console.info('[CAPT] parcool ' + CAPT.noms[i] + ' illisible ' + e) } } } return r }
function captPhysPrepare(tr) {
  var P = tr.get('phys'), p = Client.player
  CAPT_PH = { x: Number(CAPT.cmd.get('x')), z: Number(CAPT.cmd.get('z')), ax: P.get('axe') != null ? Number(P.get('axe').get(0)) : 1, az: P.get('axe') != null ? Number(P.get('axe').get(1)) : 0, n: 0, ev: {}, map: {}, A: null, chocs: [], temps: ('' + P.get('par')) == 'temps', vues: {}, s: 0 }
  captEssai('skin', () => Java.loadClass('fr.atheria.horloge.Vue').skin(('' + CAPT.cmd.get('skin')) != 'non'))
  captZPrepare(tr); captEssai('bob', () => Client.options.bobView().set(P.get('bob') == null || ('' + P.get('bob')) != 'false'))
  console.info('[CAPT] physique prete, joueur ' + p.getX().toFixed(2) + ' ' + p.getY().toFixed(2) + ' ' + p.getZ().toFixed(2) + ' monture ' + p.getVehicle())
}
function captPhysVue(tr, t, pt) {
  var H = CAPT_PH, p = Client.player; if (!H) return
  var x = p.xo + (p.getX() - p.xo) * pt, z = p.zo + (p.getZ() - p.zo) * pt
  H.s = (x - H.x) * H.ax + (z - H.z) * H.az
  var q = captCles(tr.get('phys').get('vue'), H.temps ? t : H.s), te = Number(tr.get('tension') || 1), s = t / 60
  if (!H.A) { H.A = q.slice(); H.ta = t }
  if (t != H.ta) { var k = 1 - Math.pow(0.72, t - H.ta); for (var i = 0; i < 3; i++) H.A[i] += ((q[i] || 0) - (H.A[i] || 0)) * k; H.ta = t }
  var y = H.A[0] + te * 0.5 * captBruit(s, 1), pi = H.A[1] + te * (0.4 * Math.sin(s * 5.2) + 0.4 * captBruit(s, 5)), r = (H.A[2] || 0) + te * 0.5 * captBruit(s, 9)
  var VO = tr.get('phys').get('voie'); if (VO != null) for (var vo = 0; vo < VO.size(); vo++) if (H.s >= Number(VO.get(vo).get(0)) && H.s < Number(VO.get(vo).get(1))) y += Math.max(-14, Math.min(14, (Number(VO.get(vo).get(2)) - z) * 35)) * H.ax      // garde sa ligne de course
  for (var c = 0; c < H.chocs.length; c++) { var b = (t - H.chocs[c][0]) / 60, f = H.chocs[c][1]; if (b < 0 || b > 0.9) continue; var w = f * Math.exp(-b / 0.16) * Math.sin(b * 38 + c); y += 1.6 * w; pi += 2.6 * w; r += 3 * w }
  if (H.salto) { var us = Math.max(0, Math.min(1, (t - H.salto[0]) / H.salto[1])); if (us > 0 && us < 1) pi += 360 * (us * us * (3 - 2 * us)) }
  p.setYRot(y); p.yRotO = y; p.setXRot(pi); p.xRotO = pi; p.setYHeadRot(y); p.yHeadRotO = y; CAPT_ROLL = r
}
function captPhysTick() {
  var H = CAPT_PH; if (!H || CAPT.etat != 'film' || !CAPT.h) return
  var tr = CAPT.cmd.get('trajet'), P = tr.get('phys'), T = P.get('touches'), p = Client.player, bas = {}, t = CAPT.h.i; H.n++
  H.s = (p.getX() - H.x) * H.ax + (p.getZ() - H.z) * H.az
  var fait = captFait(); for (var f = 0; f < fait.length; f++) if (H.vues[fait[f]] == null) { H.vues[fait[f]] = t; console.info('[CAPT] parcool ' + fait[f] + ' image ' + t + ' s ' + H.s.toFixed(2)) }
  if (T != null) for (var i = 0; i < T.size(); i++) {
    var E = T.get(i), n = '' + E.get('n'), g = (c) => E.get(c) != null ? Number(E.get(c)) : null
    if (H.ev[i] == null) {
      var ok = true
      if (g('s') != null && H.s < g('s')) ok = false
      if (g('i') != null && t < g('i')) ok = false
      if (E.get('sol') != null && p.onGround() != (('' + E.get('sol')) == 'true')) ok = false
      if (g('ymax') != null && p.getY() > g('ymax')) ok = false
      if (g('ymin') != null && p.getY() < g('ymin')) ok = false
      if (E.get('act') != null && fait.indexOf('' + E.get('act')) < 0) ok = false
      if (g('apres') != null && (H.ev[g('apres')] == null || H.n < H.ev[g('apres')] + (g('delai') || 0))) ok = false
      if (ok) { H.ev[i] = H.n; if (g('salto') != null) H.salto = [t, g('salto')]; if (g('dur') < 100) console.info('[CAPT] touche ' + n + ' image ' + t + ' s ' + H.s.toFixed(2) + ' y ' + p.getY().toFixed(2)) }
    }
    if (bas[n] == null) bas[n] = false
    if (H.ev[i] != null && H.n < H.ev[i] + (g('dur') || 3) && (g('fin') == null || H.s < g('fin'))) bas[n] = true
  }
  captEssai('endurance', () => { var st = Java.loadClass('com.alrex.parcool.api.stamina.AbstractLocalStamina').get(p); if (H.n < 3 || (H.n % 60 == 0)) console.info('[CAPT] endurance ' + st.value() + ' / ' + st.max() + ' epuise ' + st.isExhausted()); st.recover(st.max()) })
  if (bas.sprint && !p.isSprinting() && p.onGround() && fait.indexOf('CRAWL') < 0 && !p.horizontalCollision) p.setSprinting(true)
  for (var b in bas) { if (b == 'x') continue; if (H.map[b] === undefined) H.map[b] = captMap(b); if (H.map[b]) H.map[b].setDown(bas[b]) }
  if (H.n % 4 == 0) console.info('[CAPT] pas ' + t + ' s ' + H.s.toFixed(2) + ' y ' + p.getY().toFixed(2) + ' lat ' + ((p.getX() - H.x) * H.az + (p.getZ() - H.z) * H.ax).toFixed(2) + (p.onGround() ? ' sol' : ' air') + (p.isSprinting() ? ' sprint' : '') + ' [' + fait.join(',') + ']')
}
// vue epaule : phys.cam = [[s, recul, droite, haut, lacet, tangage], ...] (repere de la course) ; phys.bas = [[s0, s1, y], ...] = passages bas ; phys.fixe = [[i, x, y, z, lacet, tangage], ...] = plan exterieur
function captEpaule(tr, t, pt) {
  var H = CAPT_PH, P = tr.get('phys'), p = Client.player, V = Java.loadClass('fr.atheria.horloge.Vue'); if (!H) return
  var s6 = t / 60
  if (P.get('fixe') != null) { var f = captCles(P.get('fixe'), t); V.poser(f[0], f[1], f[2], f[3], f[4], 0); return }
  if (P.get('cam') == null) return
  var x = p.xo + (p.getX() - p.xo) * pt, y = p.yo + (p.getY() - p.yo) * pt, z = p.zo + (p.getZ() - p.zo) * pt, E = H.E
  if (!E) E = H.E = { t: t - 1, x: x, y: y, z: z, r: 1, q: null }
  if (t != E.t) {
    var n = t - E.t, kx = 1 - Math.pow(0.80, n), ky = 1 - Math.pow(0.90, n), kz = 1 - Math.pow(0.88, n); E.t = t
    E.x += (x - E.x) * kx; E.y += (y - E.y) * ky; E.z += (z - E.z) * kz
    var s = (E.x - H.x) * H.ax + (E.z - H.z) * H.az, q = captCles(P.get('cam'), s)
    if (!E.q) E.q = q.slice(); for (var i = 0; i < 5; i++) E.q[i] += (q[i] - E.q[i]) * (1 - Math.pow(0.90, n)); q = E.q
    var dx = H.ax, dz = H.az, rx = -dz, rz = dx, X = E.x - dx * q[0] + rx * q[1], Z = E.z - dz * q[0] + rz * q[1], Y = E.y + 1.45 + q[2], sc = s - q[0]
    var B = P.get('bas'); if (B != null) for (var b = 0; b < B.size(); b++) { var b0 = Number(B.get(b).get(0)), b1 = Number(B.get(b).get(1)), u = Math.max(0, Math.min(1, Math.min((sc - b0) / 2.2 + 1.35, (b1 - sc) / 2.2 + 1.35))); u = u * u * (3 - 2 * u); Y += (Number(B.get(b).get(2)) - Y) * u }
    var V3 = Java.loadClass('net.minecraft.world.phys.Vec3'), CC = Java.loadClass('net.minecraft.world.level.ClipContext'), CB = Java.loadClass('net.minecraft.world.level.ClipContext$Block'), CF = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
    var a = new V3(x, y + Math.max(0.35, p.getEyeHeight() * 0.7), z), c = new V3(X, Y, Z), h = Client.level.clip(new CC(a, c, CB.VISUAL, CF.NONE, p)), L = a.distanceTo(c), d = Math.min(1, Math.max(0.25, (a.distanceTo(h.getLocation()) - 0.18) / L)); if (('' + h.getType()) == 'MISS') d = 1
    E.r = d < E.r ? E.r + (d - E.r) * 0.6 : E.r + (d - E.r) * 0.08; if (E.r > d + 0.02) E.r = d
    E.p = [a.x() + (X - a.x()) * E.r, a.y() + (Y - a.y()) * E.r, a.z() + (Z - a.z()) * E.r]
    if (Math.round(t) % 30 == 0) console.info('[CAPT] epaule ' + t + ' s ' + s.toFixed(1) + ' cam ' + E.p[0].toFixed(2) + ' ' + E.p[1].toFixed(2) + ' ' + E.p[2].toFixed(2) + ' reste ' + E.r.toFixed(2))
  }
  var te = Number(tr.get('tension') || 1), l = Math.atan2(-H.ax, H.az) * 180 / Math.PI
  V.poser(E.p[0], E.p[1] + te * 0.012 * Math.sin(s6 * 9), E.p[2], l + E.q[3] + te * 0.5 * captBruit(s6 * 0.6, 2), E.q[4] + te * 0.4 * captBruit(s6 * 0.6, 6), te * 0.5 * captBruit(s6 * 0.5, 11)); CAPT_ROLL = 0
}
function captPhysFin() { captEssai('vue', () => Java.loadClass('fr.atheria.horloge.Vue').liberer()); if (CAPT_PH) { for (var b in CAPT_PH.map) if (CAPT_PH.map[b]) CAPT_PH.map[b].setDown(false) } CAPT_PH = null }
// vehicules Immersive Vehicles : tout cote serveur, le mod synchronise
CAPT.mts = null                                         // identifiant de MON vehicule : ceux de la carte ne sont jamais touches
function captMtsTrouve(level) { return CAPT.mts == null ? null : Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(level).getEntity(CAPT.mts) }
function captMts(op, x) {
  var srv = Client.getSingleplayerServer(); srv.execute(() => {
    try {
      var sp = srv.getPlayerList().getPlayers().get(0), lv = sp.serverLevel(), n = '' + op
      if (n == 'spawn') {
        var BP = Java.loadClass('net.minecraft.core.BlockPos'), V3 = Java.loadClass('net.minecraft.world.phys.Vec3'), BH = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), D = Java.loadClass('net.minecraft.core.Direction'), UC = Java.loadClass('net.minecraft.world.item.context.UseOnContext'), MH = Java.loadClass('net.minecraft.world.InteractionHand').MAIN_HAND
        sp.setYRot(Number(x.get('yaw'))); var st = sp.getMainHandItem(), bp = new BP(Number(x.get('x')), Number(x.get('y')), Number(x.get('z')))
        var sn = '' + st, r = st.useOn(new UC(sp, MH, new BH(new V3(bp.getX() + 0.5, bp.getY() + 1, bp.getZ() + 0.5), D.UP, bp, false))); var it0 = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(lv).getEntitiesOfType(Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics')).iterator(), dm = 9, nb = 0; while (it0.hasNext()) { var w0 = it0.next(); nb++; var d0 = Math.abs(w0.position.x - bp.getX()) + Math.abs(w0.position.z - bp.getZ()); if (d0 < dm) { dm = d0; CAPT.mts = w0.uniqueUUID } }
        console.info('[CAPT] mts spawn ' + sn + ' ' + r + ' vehicules sur la carte ' + nb + ' le mien a ' + dm.toFixed(2) + ' ' + CAPT.mts)
        return
      }
      if (n == 'lacher') { CAPT.mtsD = (CAPT.mtsD || []); CAPT.mtsD.push(CAPT.mts); CAPT.mts = null; console.info('[CAPT] mts decor ' + CAPT.mtsD.length); return }
      if (n == 'viderdecor') { var Wd = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(lv), nd = 0; (CAPT.mtsD || []).forEach(u => { var vd = Wd.getEntity(u); if (vd != null) { vd.remove(); Wd.removeEntity(vd); nd++ } }); CAPT.mtsD = []; console.info('[CAPT] mts decor retire ' + nd); return }
      if (n == 'vider') { var W = Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(lv), ve = captMtsTrouve(lv); if (ve != null) { ve.remove(); W.removeEntity(ve) } CAPT.mts = null; console.info('[CAPT] mts mon vehicule retire ' + (ve != null)); return }
      var v = captMtsTrouve(lv); if (v == null) { console.info('[CAPT] mts ' + n + ' : aucun vehicule'); return }
      var PS = Java.loadClass('minecrafttransportsimulator.entities.instances.PartSeat'), PE = Java.loadClass('minecrafttransportsimulator.entities.instances.PartEngine'), it = v.allParts.iterator(), q
      if (n == 'asseoir') { if (Client.player.getVehicle() != null) { console.info('[CAPT] mts deja assis'); return } sp.stopRiding(); while (it.hasNext()) { q = it.next(); if (q instanceof PS && q.placementDefinition.isController) q.removeRider() } it = v.allParts.iterator(); n = 'monter' }      // le client a rate la montee : on recommence
      if (n == 'monter') { while (it.hasNext()) { q = it.next(); if (q instanceof PS && q.placementDefinition.isController) { console.info('[CAPT] mts monter ' + q.setRider(Java.loadClass('mcinterface1211.WrapperPlayer').getWrapperFor(sp), true)); break } } }
      else if (n == 'pieces') {                               // roues, sieges : [emplacement, pack, piece, variante]
        var l = x.get('l'), PP = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), WP = Java.loadClass('mcinterface1211.WrapperPlayer').getWrapperFor(sp), mis = []
        for (var i = 0; i < l.size(); i++) { var d = l.get(i); try { var pi = v.addPartFromStack(PP.getItem('' + d.get(1), '' + d.get(2), '' + d.get(3)).getNewStack(null), WP, Math.round(Number(d.get(0))), true, false); mis.push(d.get(0) + (pi ? ' ok' : ' non')) } catch (e) { mis.push(d.get(0) + ' ' + e) } }
        console.info('[CAPT] mts pieces ' + mis.join(', '))
      }
      else if (n == 'moteur') { while (it.hasNext()) { q = it.next(); if (q instanceof PE) { var fu = 'gasoline'; try { fu = '' + q.definition.engine.fuelType } catch (e) {} v.fuelTank.manuallySet(fu, 'mts', 5000); console.info('[CAPT] mts carburant ' + fu); q.magnetoVar.setTo(1, true); q.autoStartEngine(); console.info('[CAPT] mts moteur ' + q.running) } } }
      else if (n == 'vitesse') { while (it.hasNext()) { q = it.next(); if (q instanceof PE) { if (Number(x.get('v')) > 0) q.shiftUp(); else q.shiftNeutral() } } }
      else if (n == 'var') { v.getOrCreateVariable('' + x.get('nom')).setTo(Number(x.get('v')), true) }
      else if (n == 'etat') { var e2 = '', vc = captMtsTrouve(Client.level); e2 += ' pieces serveur ' + v.allParts.size() + ' client ' + (vc ? vc.allParts.size() : 'aucun') + ' assis client ' + (Client.player.getVehicle() != null); while (it.hasNext()) { q = it.next(); if (q instanceof PE) e2 += ' moteur ' + q.running + ' tr ' + q.rpm.toFixed(0) + ' rapport ' + q.currentGearVar.currentValue } console.info('[CAPT] mts etat pos ' + v.position.x.toFixed(2) + ' ' + v.position.y.toFixed(2) + ' ' + v.position.z.toFixed(2) + ' vitesse ' + v.velocity.toFixed(3) + ' gaz ' + v.getOrCreateVariable('throttle').currentValue + ' frein main ' + v.getOrCreateVariable('p_brake').currentValue + e2 + ' monture ' + sp.getVehicle()) }
    } catch (e) { console.info('[CAPT] mts ' + op + ' ERREUR ' + e) }
  })
}
function captVoiture() {                                    // position et axes du vehicule cote client, une fois par tick
  CAPT_CAR = null; if (('' + CAPT.cmd.get('voiture')) != 'true') return
  var v = captMtsTrouve(Client.level); if (!v) return
  var m = v.orientation, o = v.prevPosition, q = v.position
  CAPT_CAR = { x: q.x, y: q.y, z: q.z, vx: q.x - o.x, vz: q.z - o.z, dx: m.m02, dz: m.m22, gx: m.m00, gz: m.m20 }
  CAPT_CAR.v = Math.sqrt(CAPT_CAR.vx * CAPT_CAR.vx + CAPT_CAR.vz * CAPT_CAR.vz)
}
function captChoc(z, k, t, L) {                             // zombie contre vehicule : true = la position est geree ici
  var C = CAPT_CAR; if (!C) return false
  var h = L.get(k).get('capot'), c = z.c
  if (h != null && t >= Number(h.get(0))) {                 // agrippe a la carrosserie [debut, lx, ly, lz, vitesse de lacher]
    if (C.v > Number(h.get(4))) return captPercute(z, k, t, C, 0.55, Number(h.get(1)) >= 0 ? 1 : -1)
    var lx = Number(h.get(1)), ly = Number(h.get(2)), lz = Number(h.get(3)), X = C.x + C.gx * lx + C.dx * lz + C.vx * 2, Z = C.z + C.gz * lx + C.dz * lz + C.vz * 2
    z.yaw = Math.atan2(-(p0x() - X), p0z() - Z) * 180 / Math.PI; c.lerpTo(X, C.y + ly, Z, z.yaw, 0, 1); c.lerpHeadTo(z.yaw, 1); c.setAggressive(true); return true
  }
  var q = captCles(z.K, t), ex = q[0] - C.x, ez = q[2] - C.z, a = ex * C.dx + ez * C.dz, l = ex * C.gx + ez * C.gz
  var G = CAPT.cmd.get('gabarit'), g0 = G ? Number(G.get(0)) : -2.4, g1 = G ? Number(G.get(1)) : 2.9, g2 = G ? Number(G.get(2)) : 1.3
  if (C.v > 0.06 && a > g0 && a < g1 + C.v * 1.5 && Math.abs(l) < g2) return captPercute(z, k, t, C, 1, l >= 0 ? 1 : -1)
  return false
}
function captHauteur(G, a) {                                // profil du dessus de la carrosserie (m au-dessus du sol) le long de la voiture
  var P = G.get('profil'), n = P.size(), g = (i, j) => Number(P.get(i).get(j)); if (a <= g(0, 0)) return g(0, 1)
  for (var i = 1; i < n; i++) if (a <= g(i, 0)) { var u = (a - g(i - 1, 0)) / (g(i, 0) - g(i - 1, 0)); return g(i - 1, 1) + (g(i, 1) - g(i - 1, 1)) * u }
  return g(n - 1, 1)
}
function captHors(z) {                                      // corps projete : il passe par-dessus la carrosserie ou est rejete sur le cote ; s'il resterait dans l'habitacle, il disparait
  var C = CAPT_CAR, H = CAPT.cmd.get('carrosserie'); if (!C || H == null) return
  var D = Number(H.get('demi')), a0 = Number(H.get('arriere')), a1 = Number(H.get('avant'))
  for (var k = 0; k < 3; k++) {                             // position visee, et celles des deux prochains ticks (la voiture avance de 1,9 m par tick)
    var X = C.x + C.vx * k, Z = C.z + C.vz * k, ex = z.p[0] - X, ez = z.p[2] - Z, a = ex * C.dx + ez * C.dz, l = ex * C.gx + ez * C.gz
    if (a < a0 || a > a1 || Math.abs(l) >= D) continue
    var h = C.y + captHauteur(H, a) + 0.4; if (z.p[1] >= h) continue
    var cote = l >= 0 ? 1 : -1
    if (Math.abs(l) < 0.95 && (h - z.p[1] < 1.1 || a > 2.6)) { z.p[1] = h; if (z.v[1] < 0.16) z.v[1] = 0.16 }
    else if (Math.abs(l) >= 0.95) { var dl = cote * D - l; z.p[0] += C.gx * dl; z.p[2] += C.gz * dl; var vl = z.v[0] * C.gx + z.v[2] * C.gz, m = cote * 0.14 - vl; if (cote * vl < 0.14) { z.v[0] += C.gx * m; z.v[2] += C.gz * m } }
    else { z.cache = true; console.info('[CAPT] corps masque'); return }
  }
}
function p0x() { return Client.player.getX() } function p0z() { return Client.player.getZ() }
function captPercute(z, k, t, C, f, cote) {
  var r = (k * 7919 % 100) / 100, sv = z.s, u = C.v * (0.75 + 0.5 * r) * f, lat = cote * (0.10 + 0.34 * C.v * (0.3 + r))
  z.mort = t; z.p = [z.c.getX(), z.c.getY(), z.c.getZ()]; z.v = [C.dx * u + C.gx * lat, 0.10 + (0.28 + 0.42 * r) * Math.min(1, C.v * 1.6), C.dz * u + C.gz * lat]; if (CAPT.cmd.get('carrosserie') != null) { var ev = Math.max(0.05, C.v * 1.12); if (u < ev) { z.v[0] += C.dx * (ev - u); z.v[2] += C.dz * (ev - u) } z.v[1] += 0.10 } z.drag = 0.94; z.spin = cote * (12 + 40 * r)
  if (CAPT_PH) CAPT_PH.chocs.push([t, 0.5 + Math.min(1, C.v * 1.5) * 0.6])
  Client.getSingleplayerServer().execute(() => { sv.setHealth(0); sv.die(sv.damageSources().generic()) })
  console.info('[CAPT] percute ' + k + ' image ' + t + ' vitesse ' + (C.v * 20).toFixed(1) + ' m/s'); return true
}
console.info('[CAPT] v4 physique chargee')
