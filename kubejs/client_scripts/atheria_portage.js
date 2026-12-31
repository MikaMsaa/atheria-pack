// Atheria - dessin du portage d'un joueur à terre (serveur : server_scripts/atheria_portage.js, Mika 6/12).
// Le porté monte sur le porteur (lien de monture, synchronisé par le jeu : tous les clients le voient sans paquet).
// Ici, pour chaque porté visible :
//  - il est couché en travers des épaules du porteur (First Aid le garde allongé), tourné avec lui ;
//  - les gestes : le porteur tient le porté d'un bras (emote porter_dos), le porté pend, inerte (emote porte_dos).
//    À la première personne, on ne joue pas le geste du porteur sur soi (la caméra pencherait vers le sol).
//  - l'astuce envoyée par le serveur affiche les VRAIES touches du joueur (Accroupir, Utiliser), même réassignées.
var PORTAGE_CLIENT = {
  // réglages de position (blocs) : hauteur sous la place de passager, décalage vers l'arrière du porteur,
  // décalage le long du corps couché (pour centrer le corps sur les épaules)
  dy: -0.9, recul: 0.3, pivot: 0.9, bascule: 90,
  Quat: Java.loadClass('org.joml.Quaternionf'),
  vus: {},
  tic: 0,
  vueAvant: null, vueDos: false,
  // calculés une fois par tick (27/12, images par seconde) : « quelqu'un est porté » et « moi, je porte ou suis porté »
  actif: false, charge: false,
  CameraType: Java.loadClass('net.minecraft.client.CameraType'),
  Pose: Java.loadClass('net.minecraft.world.entity.Pose'),
  emotes: null
}
try { PORTAGE_CLIENT.emotes = Java.loadClass('fr.atheria.emotes.Emotes') } catch (e) { }

function atheriaPortageClientLerp(a, b, t) {
  var d = ((b - a) % 360 + 540) % 360 - 180
  return a + d * t
}

NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderPlayerEvent$Pre', event => {
  if (!PORTAGE_CLIENT.actif) return
  try {
    var p = event.getEntity(), v = p.getVehicle()
    if (!v || !v.isPlayer()) return
    var C = PORTAGE_CLIENT, pt = event.getPartialTick()
    // porteur local à la première personne : le corps sur son dos ne se dessine pas (il couperait l'écran en
    // gros blocs dès qu'on tourne la tête) ; l'action en bas de l'écran rappelle qui il porte
    if (v.getId() == Client.player.getId() && Client.options.getCameraType().isFirstPerson()) { event.setCanceled(true); return }
    var yaw = atheriaPortageClientLerp(v.yBodyRotO, v.yBodyRot, pt)
    // le porté est tourné de profil par rapport au porteur (tête d'un côté, jambes de l'autre)
    p.yBodyRotO = p.yBodyRot = yaw + 90
    p.yHeadRotO = p.yHeadRot = yaw + 90
    var ps = event.getPoseStack()
    ps.pushPose()
    C.vus[p.getId()] = true
    var r = yaw * Math.PI / 180
    // avant du porteur (repère du monde) : (-sin, 0, cos)
    var fx = -Math.sin(r), fz = Math.cos(r)
    ps.translate(-fx * C.recul, C.dy + (v.isCrouching() ? -0.2 : 0), -fz * C.recul)
    // couché ventre sur les épaules : rotation de 90° autour de l'axe avant du porteur, pivot au bassin
    ps.translate(0, C.pivot, 0)
    ps.mulPose(new C.Quat().rotationAxis(C.bascule * Math.PI / 180, fx, 0, fz))
    ps.translate(0, -C.pivot, 0)
  } catch (e) {
    console.error('[Atheria portage] dessin : ' + e)
  }
})

NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderPlayerEvent$Post', event => {
  if (!PORTAGE_CLIENT.actif) return
  try {
    var p = event.getEntity()
    if (!PORTAGE_CLIENT.vus[p.getId()]) return
    delete PORTAGE_CLIENT.vus[p.getId()]
    event.getPoseStack().popPose()
  } catch (e) {
    console.error('[Atheria portage] dessin fin : ' + e)
  }
})

// gestes, rafraîchis chaque seconde (l'emote se prolonge sans recommencer)
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  // aucune erreur ne doit sortir d'ici : une exception dans le tick client ferme le jeu
  try {
    var mc = Client
    if (!mc.level || !mc.player) return
    var actif = false
    mc.level.players.forEach(p => { var v = p.getVehicle(); if (v && v.isPlayer()) actif = true })
    PORTAGE_CLIENT.actif = actif
    // porté : sa caméra serait au-dessus de la tête du porteur, loin de son corps couché sur les épaules.
    // On passe en vue de dos le temps du portage (il se voit sur le dos de l'autre), puis on rend sa vue.
    var veh = mc.player.getVehicle(), porte = !!(veh && veh.isPlayer())
    if (porte && PORTAGE_CLIENT.vueDos && mc.options.getCameraType().isFirstPerson()) {
      PORTAGE_CLIENT.vueAvant = mc.options.getCameraType()
      mc.options.setCameraType(PORTAGE_CLIENT.CameraType.THIRD_PERSON_BACK)
    } else if (!porte && PORTAGE_CLIENT.vueAvant) {
      mc.options.setCameraType(PORTAGE_CLIENT.vueAvant)
      PORTAGE_CLIENT.vueAvant = null
    }
    // bêta 20/12, vue du porté qui saute : First Aid change la pose d'un joueur à terre selon la place autour de lui
    // (allongé ou accroupi), à chaque tick ; porté, il frôle les murs et les portes, sa pose et la hauteur de ses yeux
    // alternaient, et son corps basculait sur le dos du porteur. Tant qu'il est porté et à terre, il reste en pose
    // « debout » : c'est le dessin plus haut qui le couche en travers des épaules (le serveur fait de même).
    if (actif && PORTAGE_VISEE.FA) mc.level.players.forEach(p => {
      var v = p.getVehicle()
      if (!v || !v.isPlayer()) return
      var m = PORTAGE_VISEE.FA.getExistingDamageModel(p)
      if (m != null && m.isUnconscious()) p.setForcedPose(PORTAGE_CLIENT.Pose.STANDING)
    })
    // règle HUD (aucun chevauchement) : à terre, First Aid écrit aussi sa consigne en rouge dans la barre d'action du jeu,
    // sous notre bandeau « Tu es à terre… ». Son écran central dit déjà la même chose : on vide cette ligne.
    if (PORTAGE_HUD && PORTAGE_VISEE.FA) {
      var moi = PORTAGE_VISEE.FA.getExistingDamageModel(mc.player)
      if (moi != null && moi.isUnconscious()) mc.gui.setOverlayMessage(Text.of(''), false)
    }
    PORTAGE_CLIENT.tic = (PORTAGE_CLIENT.tic + 1) % 10
    if (!actif || PORTAGE_CLIENT.tic != 0 || !PORTAGE_CLIENT.emotes) return
    var premiere = mc.options.getCameraType().isFirstPerson()
    mc.level.players.forEach(p => {
      var v = p.getVehicle()
      if (!v || !v.isPlayer()) return
      PORTAGE_CLIENT.emotes.jouer(p.getId(), 'porte_dos', 30)
      if (!(premiere && v.getId() == mc.player.getId())) PORTAGE_CLIENT.emotes.jouer(v.getId(), 'porter_dos', 30)
    })
  } catch (e) {
    console.error('[Atheria portage] gestes : ' + e)
  }
})

// messages du serveur, avec les touches réelles du joueur
var PORTAGE_HUD = null
try { PORTAGE_HUD = Java.loadClass('fr.atheria.hud.AtheriaHud') } catch (e) { }

function atheriaPortageTouche(k) {
  try { return String(k.getTranslatedKeyMessage().getString()) } catch (e) { return '?' }
}

function atheriaPortageAction(icone, texte, couleur) {
  if (!PORTAGE_HUD) { Client.player.displayClientMessage(Text.of(texte), true); return }
  var CT = Java.loadClass('net.minecraft.nbt.CompoundTag'), d = new CT()
  d.putString('t', 'action'); d.putString('icone', icone); d.putString('texte', texte); d.putString('couleur', couleur || '')
  PORTAGE_HUD.recevoir(d)
}

NetworkEvents.dataReceived('atheria_portage', event => {
  try {
    var d = event.data, etat = String(d.getString('etat')), o = Client.options
    var acc = atheriaPortageTouche(o.keyShift), use = atheriaPortageTouche(o.keyUse)
    if (etat == 'astuce') {
      var refus = String(d.getString('refus'))
      PORTAGE_VISEE.refus[String(d.getString('nom'))] = { texte: refus, quand: Date.now() }
      // déjà affichée sous le viseur : pas de doublon en bas de l'écran
      if (PORTAGE_VISEE.cible && Date.now() - PORTAGE_VISEE.vu < 1500) return
      // un soin en main à côté du blessé : First Aid écrit « Secourir … » et sa barre au même endroit (25/12, vu en jeu)
      if (String(Client.player.getMainHandItem().id).indexOf('firstaid:') == 0 || (PORTAGE_VISEE.FACli && PORTAGE_VISEE.FACli.hasInteractionPrompt())) return
      var vide = d.getInt('main') == 1
      atheriaPortageAction('minecraft:leather_chestplate', refus ? d.getString('nom') + ' est à terre. ' + refus
        : d.getString('nom') + ' est à terre. ' + (vide ? '' : 'Vide ta main, puis ') + acc + ' + ' + use + ' sur lui : le porter sur ton dos.', refus ? 'ambre' : '')
    } else if (etat == 'a_terre') {
      // revue du 20/12 (règle HUD, aucun chevauchement) : l'écran « À TERRE » de First Aid dit déjà « Un joueur peut te
      // relever ou te porter » ; à une grande échelle d'interface ses lignes descendent jusqu'à ce bandeau. On ne l'affiche
      // plus quand First Aid est là.
      if (PORTAGE_VISEE.FA) return
      // 16/12 : défibrillateur en main, First Aid ajoute trois lignes (auto-défibrillation, barre de charge) et son texte
      // descend jusqu'à cette bande : on ne l'affiche pas, la consigne de First Aid suffit.
      try {
        var jp = Client.player
        if (jp && (String(jp.getMainHandItem().id) == 'firstaid:defibrillator' || String(jp.getOffhandItem().id) == 'firstaid:defibrillator')) return
      } catch (e) {}
      atheriaPortageAction('minecraft:leather_chestplate', 'Tu es à terre. Un allié peut te soigner, ou te porter sur son dos (' + acc + ' + ' + use + ', main vide).', '')
    } else if (etat == 'porte') {
      atheriaPortageAction('minecraft:leather_chestplate', 'Tu portes ' + d.getString('nom') + '. Maintiens ' + acc + ' pour le poser.', 'vert')
    } else if (etat == 'porte_par') {
      atheriaPortageAction('minecraft:leather_chestplate', d.getString('nom') + ' te porte. ' + acc + ' pour descendre.', '')
    }
  } catch (e) {
    console.error('[Atheria portage] message : ' + e)
  }
})

// Mika 7/12 : « la touche devrait aussi s'afficher quand on le vise en étant proche de lui, comme First Aid qui dit
// qu'il faut s'accroupir pour le stabiliser ». Sous le viseur, juste sous l'invite de First Aid (titre à H/2-2,
// détail à H/2+12, barre et chrono jusqu'à H/2+46 quand on tient un soin), une ligne avec les VRAIES touches.
// Le client sait lui-même qui est à terre (First Aid synchronise l'état des autres joueurs). Le refus éventuel
// (seulement physique : déjà porté, échelle, eau, cinématique) vient du serveur, qui l'envoie toutes les secondes à moins de 6 blocs.
// Masquée pendant une consigne au centre bas (atheria_indice.js, 64 % de la hauteur) : pas de chevauchement.
var PORTAGE_VISEE = {
  refus: {}, cible: null, vu: 0, erreur: false, portee2: 16,
  FA: null, FACli: null, EHR: Java.loadClass('net.minecraft.world.phys.EntityHitResult')
}
try { PORTAGE_VISEE.FA = Java.loadClass('ichttt.mods.firstaid.common.util.CommonUtils') } catch (e) { }
try { PORTAGE_VISEE.FACli = Java.loadClass('ichttt.mods.firstaid.client.ClientEventHandler') } catch (e) { }

function atheriaPortageVisee(mc) {
  var me = mc.player, h = mc.hitResult
  if (!me || !h || !PORTAGE_VISEE.FA || !(h instanceof PORTAGE_VISEE.EHR)) return null
  var q = h.getEntity()
  if (!q || !q.isPlayer() || q.getId() == me.getId() || q.isPassenger() || !q.isAlive()) return null
  if (me.distanceToSqr(q) > PORTAGE_VISEE.portee2) return null
  if (atheriaPortageCharge(me) || me.isSpectator()) return null
  try {
    var mm = PORTAGE_VISEE.FA.getExistingDamageModel(me)
    if (mm != null && mm.isUnconscious()) return null
    var m = PORTAGE_VISEE.FA.getExistingDamageModel(q)
    return (m != null && m.isUnconscious()) ? q : null
  } catch (e) { return null }
}

NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderGuiEvent$Post', event => {
  if (PORTAGE_VISEE.erreur) return
  try {
    var mc = Client
    PORTAGE_VISEE.cible = null
    if (!mc.player || mc.options.hideGui || mc.screen != null) return
    var q = atheriaPortageVisee(mc)
    if (!q) return
    PORTAGE_VISEE.cible = q; PORTAGE_VISEE.vu = Date.now()
    if (typeof INDICE !== 'undefined' && INDICE.texte && Date.now() >= INDICE.debut) return
    var nom = String(q.getGameProfile().getName())
    var r = PORTAGE_VISEE.refus[nom], refus = (r && Date.now() - r.quand < 4000) ? String(r.texte) : ''
    var o = mc.options, acc = atheriaPortageTouche(o.keyShift), use = atheriaPortageTouche(o.keyUse)
    var vide = mc.player.getMainHandItem().isEmpty()
    var texte = refus ? 'Porter : ' + refus
      : (vide ? '' : 'Main vide, puis ') + acc + ' + ' + use + ' : le porter sur ton dos'
    var g = event.getGuiGraphics(), w = g.guiWidth(), hh = g.guiHeight()
    var y = Math.floor(hh / 2) + 26
    var F = PORTAGE_VISEE.FACli
    if (F) {
      try {
        if (!F.hasInteractionPrompt()) y = Math.floor(hh / 2) + 12
        else if (F.getInteractionHoldDurationSeconds() > 0) y = Math.floor(hh / 2) + 50
      } catch (e) { }
    }
    var c = (refus ? 0xFFE0A040 : 0xFFB8E0A8) | 0
    var tw = mc.font.width(texte)
    g.fill(Math.floor(w / 2 - tw / 2) - 4, y - 2, Math.floor(w / 2 + tw / 2) + 4, y + 10, 0x66000000)
    g['drawCenteredString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](mc.font, texte, Math.floor(w / 2), y, c)
  } catch (e) {
    PORTAGE_VISEE.erreur = true
    console.error('[Atheria portage] visée : ' + e)
  }
})

// porteur (ou porté) : pas de course ni de parkour. Le client décide de sa vitesse : on relâche la touche de course
// avant le calcul du mouvement, et on refuse les actions ParCool (course rapide, s'accrocher, grimper, glissade...).
function atheriaPortageCharge(p) {
  if (!p) return false
  if (p.isPassenger() && p.getVehicle().isPlayer()) return true
  var r = false
  p.getPassengers().forEach(q => { if (q.isPlayer()) r = true })
  return r
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Pre', event => {
  try {
    var mc = Client
    PORTAGE_CLIENT.charge = !!mc.player && atheriaPortageCharge(mc.player)
    if (!PORTAGE_CLIENT.charge) return
    mc.options.keySprint.setDown(false)
    if (mc.player.isSprinting()) mc.player.setSprinting(false)
  } catch (e) { }
})
var PORTAGE_CHUTE = null   // chargé en portant quelqu'un, jamais pendant le lancement (blocage du 25/12)
function atheriaPortageParcool(event) {
  if (!PORTAGE_CLIENT.charge) return
  try {
    var p = event.getPlayer()
    if (!p || !atheriaPortageCharge(p)) return
    if (!PORTAGE_CHUTE) PORTAGE_CHUTE = Java.loadClass('com.alrex.parcool.common.action.impl.Breakfall')
    // instanceof et non getClass, que KubeJS interdit : l'erreur laissait passer toutes les acrobaties
    if (event.getAction() instanceof PORTAGE_CHUTE) return
    event.setCanceled(true)
  } catch (e) { }
}
try {
  NativeEvents.onEvent('com.alrex.parcool.api.action.ParCoolActionEvent$TryToStart', event => atheriaPortageParcool(event))
  NativeEvents.onEvent('com.alrex.parcool.api.action.ParCoolActionEvent$TryToContinue', event => atheriaPortageParcool(event))
} catch (e) { console.warn('[Atheria portage] ParCool absent : ' + e) }

// à terre, le serveur refuse le tir et la recharge : l'arme ne doit pas non plus faire semblant chez le joueur
function atheriaTerreArme(p, event) {
  try {
    if (!p || !p.isPlayer() || !p.level.isClientSide() || !PORTAGE_VISEE.FA) return
    var m = PORTAGE_VISEE.FA.getExistingDamageModel(p)
    if (m != null && m.isUnconscious()) event.setCanceled(true)
  } catch (x) { }
}
;['GunShootEvent', 'GunFireEvent', 'GunMeleeEvent', 'GunReloadEvent'].forEach(n => { try { NativeEvents.onEvent('com.tacz.guns.api.event.common.' + n, event => atheriaTerreArme(n == 'GunReloadEvent' ? event.getEntity() : event.getShooter(), event)) } catch (x) { } })
