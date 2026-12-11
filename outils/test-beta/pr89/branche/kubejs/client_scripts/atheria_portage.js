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
  CameraType: Java.loadClass('net.minecraft.client.CameraType'),
  emotes: null
}
try { PORTAGE_CLIENT.emotes = Java.loadClass('fr.atheria.emotes.Emotes') } catch (e) { }

function atheriaPortageClientLerp(a, b, t) {
  var d = ((b - a) % 360 + 540) % 360 - 180
  return a + d * t
}

NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderPlayerEvent$Pre', event => {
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
    PORTAGE_CLIENT.tic = (PORTAGE_CLIENT.tic + 1) % 10
    if (PORTAGE_CLIENT.tic != 0 || !PORTAGE_CLIENT.emotes) return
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
      var vide = d.getInt('main') == 1
      atheriaPortageAction('minecraft:leather_chestplate', refus ? d.getString('nom') + ' est à terre. ' + refus
        : d.getString('nom') + ' est à terre. ' + (vide ? '' : 'Vide ta main, puis ') + acc + ' + ' + use + ' sur lui : le porter sur ton dos.', refus ? 'ambre' : '')
    } else if (etat == 'a_terre') {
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
    if (!mc.player || !atheriaPortageCharge(mc.player)) return
    mc.options.keySprint.setDown(false)
    if (mc.player.isSprinting()) mc.player.setSprinting(false)
  } catch (e) { }
})
function atheriaPortageParcool(event) {
  try {
    var p = event.getPlayer()
    if (!p || !atheriaPortageCharge(p)) return
    if (String(event.getAction().getClass().getSimpleName()) == 'Breakfall') return
    event.setCanceled(true)
  } catch (e) { }
}
try {
  NativeEvents.onEvent('com.alrex.parcool.api.action.ParCoolActionEvent$TryToStart', event => atheriaPortageParcool(event))
  NativeEvents.onEvent('com.alrex.parcool.api.action.ParCoolActionEvent$TryToContinue', event => atheriaPortageParcool(event))
} catch (e) { console.warn('[Atheria portage] ParCool absent : ' + e) }
