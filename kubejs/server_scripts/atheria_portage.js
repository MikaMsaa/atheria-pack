// Atheria - porter un joueur à terre (Mika 6/12 : « pouvoir porter un joueur, coéquipier ou non, pendant qu'il est à
// terre, avec une animation ; le porter sur son dos te donne un effet de lenteur »).
// À terre = First Aid l'a mis K.-O. (knockdownMode ALWAYS : tête ou torse à zéro). Le porté est installé en travers des
// épaules du porteur (il monte sur lui : position fluide pour tout le monde) ; le dessin et les gestes sont faits par
// client_scripts/atheria_portage.js et les emotes porter_dos / porte_dos.
//  - PRENDRE : accroupi, main vide, clic droit sur le joueur à terre (la touche réelle du joueur est montrée à l'écran
//    quand on s'approche d'un joueur à terre) ;
//  - POSER : rester accroupi une seconde et demie. Le porté peut aussi descendre de lui-même (sa touche Accroupir) ;
//  - le porteur est ralenti (lenteur II), ne saute plus aussi haut, ne peut ni tirer ni frapper : les mains sont prises.
// On le pose tout seul (au sol, derrière soi, sur un bloc libre) quand : le porté se relève (soigné) ou meurt, le porteur
// tombe à terre, meurt ou se déconnecte, monte à une échelle, nage, monte dans un véhicule, change de monde, ou qu'une
// cinématique commence pour l'un des deux. Une déconnexion du porté libère le porteur.
// Mika 7/12 : on peut porter N'IMPORTE QUEL joueur à terre, en toute circonstance (alliance ou non, premières heures protégées,
// zone sûre) : seule la main vide est exigée. Restent les empêchements physiques (déjà porté, échelle, eau, cinématique).
var PORTAGE = {
  periode: 5,
  poserTicks: 30,             // accroupi 1,5 s
  rayonAstuce: 6,
  lenteur: 1,                 // lenteur II
  saut: -0.12,                // force de saut retirée (0,42 au départ) : on ne grimpe plus un bloc entier d'un bond
  execGarde: true,            // achever un allié (tir allié interdit) ou un joueur protégé est refusé ; false = comme le mod
  seulRayon: 16,              // à terre : on ne se relève seul que sans monstre à moins de 16 blocs (0 = jamais seul, toujours un secours)
  liens: {}                   // porteur (uuid) -> porté (uuid)
}

var PORTAGE_FA = { cu: undefined }
function atheriaATerre(p) {
  if (!p || !p.isPlayer() || !p.isAlive()) return false
  if (PORTAGE_FA.cu === undefined) {
    try { PORTAGE_FA.cu = Java.loadClass('ichttt.mods.firstaid.common.util.CommonUtils') } catch (e) { PORTAGE_FA.cu = null }
  }
  if (!PORTAGE_FA.cu) return false
  try {
    var m = PORTAGE_FA.cu.getExistingDamageModel(p)
    return m != null && m.isUnconscious()
  } catch (e) {
    return false
  }
}

// relève un joueur à terre sans secouriste (fin d'une soirée : plus personne ne viendrait) : First Aid remet à 1 point ses
// blessures mortelles, puis le remet debout après son délai habituel ; un peu de soin par-dessus, sinon il retombait à la 1re chute
function atheriaRelever(p) {
  if (!atheriaATerre(p)) return false
  try { PORTAGE_FA.cu.getExistingDamageModel(p).revivePlayer(p); p.heal(8); return true }
  catch (e) { console.error('[Atheria portage] relever ' + p.username + ' : ' + e); return false }
}

// 25/12 (banc, Normal, vrai client) : un joueur à terre bien nourri et désaltéré (tout nouvel arrivant) était « stabilisé »
// par la régénération naturelle en 0,5 à 4 s (elle soigne d'abord la tête ou le torse à 0), se relevait 6 s plus tard
// avec 0,1 à 0,5 point, retombait au premier coup, et ainsi de suite : 10 mises à terre en 2 minutes face à 1 seul
// zombie, sans mourir et sans pouvoir abandonner (l'abandon est fermé pendant la stabilisation). Tant qu'un monstre est
// à moins de PORTAGE.seulRayon blocs, plus aucun soin naturel ou de potion ne relève : il faut un secours (bandage 8 s,
// défibrillateur 3 s, adrénaline ; ils écrivent les points sans passer par cet événement), abandonner, ou ramper à
// l'écart. Sans monstre autour, rien ne change : nourri et désaltéré, on se relève seul comme avant.
// KubeJS écoute en priorité normale, avant First Aid (basse), qui ignore un événement déjà annulé.
// shortcut: chaque soin refusé coûte quand même de la faim (jeu de base) : après 8 à 16 s avec un monstre à côté, la
// faim passe sous 18 et le joueur ne se relève plus seul, même à l'abri. À reprendre si Mika veut une vraie « seconde
// chance » en solo (compte à rebours affiché, sans condition de faim).
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingHealEvent', event => {
  try {
    var e = event.getEntity()
    if (!e.isPlayer() || !atheriaATerre(e)) return
    if (!PORTAGE_FA.cu.getExistingDamageModel(e).isCriticalDowned()) return
    var r = PORTAGE.seulRayon
    if (r > 0 && !e.level.getEntitiesWithin(AABB.of(e.x - r, e.y - r, e.z - r, e.x + r, e.y + r, e.z + r)).some(m => m.isAlive() && m.isMonster())) return
    event.setCanceled(true)
  } catch (x) { }
})

// 25/12 : achever un joueur à terre (First Aid : accroupi 5 s, épée ou outil en main) n'est pas un coup. Ni la protection
// des 3 premières heures (atheria_pvp_debutant.js) ni le tir allié (interdit par défaut, réglé par le chef d'alliance)
// ne s'en mêlaient : un allié achevait son ami, n'importe qui achevait un nouvel arrivant. Le mod n'offre aucun
// évènement à annuler, et son client peut demander l'exécution d'un coup : le serveur exige seulement que l'exécuteur
// soit accroupi. Donc celui qui s'apprête à achever un joueur qu'il n'a pas le droit de blesser n'est plus accroupi
// côté serveur, juste avant le contrôle du mod à chaque tick (le maintien de 5 s ne compte plus rien) et à la fin du
// tick (la demande du client est refusée).
// Banc anti-triche 25/12 : sous un plafond de 1,5 bloc, le jeu remettait la posture accroupie avant le contrôle du mod,
// et un nouvel arrivant à terre était achevé en 4,4 s sans toucher une touche ; remis debout, l'exécuteur avait la tête
// dans le plafond (étouffement compté à chaque tick, marche bloquée au bord des blocs). Là où debout ne tient pas, il
// est mis à plat ventre : les autres le voient ramper tant qu'il garde l'arme en main près du joueur à terre.
// shortcut: l'écran de l'exécuteur montre encore sa jauge, seul le message dit non ; près d'un allié à terre, arme en
// main, on ne peut plus s'accroupir (au bord d'un vide aussi). À remplacer par un contrôle dans le mod (fil des mods).
var EXEC = { soins: { 'firstaid:bandage': 1, 'firstaid:plaster': 1, 'firstaid:defibrillator': 1, 'firstaid:adrenaline_injector': 1 }, pdm: undefined, debout: null, ramper: null }

// la cible que First Aid retiendrait pour une exécution : même ordre des mains, même rayon, le plus proche ; sinon null
function atheriaExecCible(server, p) {
  var cu = PORTAGE_FA.cu, m = p.getMainHandItem(), o = p.getOffhandItem()
  if (EXEC.soins[String(m.id)]) return null
  if (!cu.isExecutionItem(m) && (EXEC.soins[String(o.id)] || !cu.isExecutionItem(o))) return null
  var r = EXEC.pdm.getRescueRange(), d2 = r * r, cible = null, dim = String(p.level.dimension)
  server.players.forEach(q => {
    if (String(q.uuid) == String(p.uuid) || !q.isAlive() || String(q.level.dimension) != dim) return
    var dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = dx * dx + dy * dy + dz * dz
    if (d > d2) return
    var modele = cu.getExistingDamageModel(q)
    if (modele == null || !modele.canBeRescued()) return
    d2 = d; cible = q
  })
  return cible
}

// la raison du refus, ou '' : les règles d'un coup entre ces deux joueurs
function atheriaExecRefus(server, auteur, cible) {
  if (typeof atheriaPvpBloque === 'function' && atheriaPvpBloque(cible, auteur)) {
    var ma = atheriaPvpProtectionMin(auteur)
    return ma > 0 ? 'Tu es encore protégé pendant ' + atheriaPvpDuree(ma) + ' : pas de combat entre joueurs.'
      : cible.username + ' vient d\'arriver : protégé encore ' + atheriaPvpDuree(atheriaPvpProtectionMin(cible)) + '.'
  }
  if (typeof atheriaMemeAlliance === 'function' && atheriaMemeAlliance(auteur, cible)
    && !(typeof atheriaAllianceTirAllie === 'function' && atheriaAllianceTirAllie(server, atheriaAlliance(auteur).id))) {
    return 'Tu ne peux pas achever un allié. Avec un bandage en main, tu le relèves.'
  }
  return ''
}

NativeEvents.onEvent('net.neoforged.neoforge.event.tick.ServerTickEvent$Post', event => {
  if (!PORTAGE.execGarde || !PORTAGE_FA.cu) return
  try {
    var server = event.getServer()
    if (EXEC.pdm === undefined) {
      EXEC.pdm = null
      EXEC.debout = Java.loadClass('net.minecraft.world.entity.Pose').STANDING
      EXEC.ramper = Java.loadClass('net.minecraft.world.entity.Pose').SWIMMING
      EXEC.pdm = Java.loadClass('ichttt.mods.firstaid.common.damagesystem.PlayerDamageModel')
    }
    if (!EXEC.pdm) return
    server.players.forEach(p => {
      if (!p.isShiftKeyDown() && !p.isCrouching()) return
      var cible = atheriaExecCible(server, p)
      if (!cible) return
      var raison = atheriaExecRefus(server, p, cible)
      if (!raison) return
      p.setShiftKeyDown(false)
      atheriaExecRefuser(p, raison)
    })
  } catch (x) { }
})

// pas accroupi, dans une posture qui tient à cet endroit : debout, ou à plat ventre sous un plafond bas
function atheriaExecRefuser(p, raison) {
  var debout = p.getDimensions(EXEC.debout).makeBoundingBox(p.position()).deflate(1.0E-7)
  p.setPose(p.level.noCollision(p, debout) ? EXEC.debout : EXEC.ramper)
  if (typeof atheriaPvpRappel === 'function') atheriaPvpRappel(p, raison)
  // l'astuce « le porter » (toutes les 2,5 s, même bandeau) effaçait ce refus en 1 s (banc 25/12) : elle attend 4 s
  p.persistentData.putLong('atheria_portage_astuce', Date.now() + 1500)
}

// le même contrôle juste avant celui de First Aid (priorité haute, dans le tick du joueur, après le calcul de sa posture)
NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').HIGH, 'net.neoforged.neoforge.event.tick.PlayerTickEvent$Post', event => {
  if (!PORTAGE.execGarde || !EXEC.pdm) return
  try {
    var p = event.getEntity()
    if (p.level.isClientSide() || !p.isCrouching()) return
    var cible = atheriaExecCible(p.server, p)
    var raison = cible ? atheriaExecRefus(p.server, p, cible) : ''
    if (raison) atheriaExecRefuser(p, raison)
  } catch (x) { }
})

function atheriaPortageDe(p) {
  var k = PORTAGE.liens[String(p.uuid)]
  if (!k) return null
  return p.server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(k))
}

// les objets Java ne se comparent pas avec == en JavaScript : on compare les UUID
function atheriaMemeJoueur(a, b) {
  return a != null && b != null && String(a.uuid) == String(b.uuid)
}

function atheriaPorteur(p) {
  var v = p.getVehicle()
  return v && v.isPlayer() && PORTAGE.liens[String(v.uuid)] == String(p.uuid) ? v : null
}

// raison du refus, ou '' si c'est possible
function atheriaPortageRefus(porteur, porte) {
  if (PORTAGE.liens[String(porteur.uuid)]) return 'Tu portes déjà quelqu\'un.'
  if (atheriaATerre(porteur) || porteur.isPassenger() || porteur.isSpectator()) return 'Pas dans cet état.'
  if (porte.isPassenger()) return 'Quelqu\'un le porte déjà.'
  if (typeof atheriaCineProtege === 'function' && (atheriaCineProtege(porteur) || atheriaCineProtege(porte))) return 'Pas maintenant.'
  if (porteur.onClimbable() || porteur.isInWater()) return 'Il faut avoir les pieds au sec et sur le sol.'
  return ''
}

function atheriaPortageCommande(server, c) {
  server.runCommandSilent(c)
}

// modificateur de saut posé et retiré directement (une commande ne trouve plus le joueur pendant sa déconnexion)
var PORTAGE_ATTR = { id: null }
function atheriaPortageSaut(p, actif) {
  try {
    var RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), AM = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
    var Attrs = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
    if (!PORTAGE_ATTR.id) PORTAGE_ATTR.id = RL.parse('atheria:portage')
    var inst = p.getAttribute(Attrs.JUMP_STRENGTH)
    if (!inst) return
    inst['removeModifier(net.minecraft.resources.ResourceLocation)'](PORTAGE_ATTR.id)
    if (actif) inst.addTransientModifier(new AM(PORTAGE_ATTR.id, PORTAGE.saut, Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation').ADD_VALUE))
  } catch (e) {
    console.error('[Atheria portage] saut : ' + e)
  }
}

// le jeu n'envoie jamais au porteur lui-même la liste de ses passagers (il ne se « suit » pas) :
// sans ce paquet, son propre écran laisse le porté couché par terre là où il l'a ramassé
function atheriaPortageSynchro(porteur) {
  try {
    var P = Java.loadClass('net.minecraft.network.protocol.game.ClientboundSetPassengersPacket')
    porteur.connection.send(new P(porteur))
  } catch (e) { console.error('[Atheria portage] synchro : ' + e) }
}

function atheriaPortagePrendre(porteur, porte) {
  var refus = atheriaPortageRefus(porteur, porte)
  if (refus) { atheriaHudAction(porteur, 'minecraft:barrier', refus, 'rouge'); return false }
  if (!porte['startRiding(net.minecraft.world.entity.Entity,boolean)'](porteur, true)) return false
  PORTAGE.liens[String(porteur.uuid)] = String(porte.uuid)
  atheriaPortageSynchro(porteur)
  porteur.persistentData.putInt('atheria_portage_accroupi', 0)
  porteur.persistentData.putDouble('atheria_portage_sol', porteur.y)
  porteur.persistentData.putInt('atheria_portage_suspendu', 0)
  var server = porteur.server
  atheriaPortageSaut(porteur, true)
  porteur.potionEffects.add('minecraft:slowness', 60, PORTAGE.lenteur, false, false)
  server.runCommandSilent('playsound minecraft:item.armor.equip_leather player @a ' + porteur.x + ' ' + porteur.y + ' ' + porteur.z + ' 0.8 0.8')
  porteur.sendData('atheria_portage', { etat: 'porte', nom: String(porte.username) })
  porte.sendData('atheria_portage', { etat: 'porte_par', nom: String(porteur.username) })
  if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(porteur, 'portage', 0)
  console.info('[Atheria portage] ' + porteur.username + ' porte ' + porte.username)
  return true
}

// parkour (ParCool : s'accrocher, grimper, saut de mur) : le porteur monte bien plus haut qu'un saut ralenti
// (0,4 bloc) ou reste suspendu en l'air sans tomber. Mesuré toutes les 5 ticks depuis son dernier appui au sol.
function atheriaPortageGrimpe(p) {
  var d = p.persistentData
  if (p.onGround() || p.isInWater()) { d.putDouble('atheria_portage_sol', p.y); d.putInt('atheria_portage_suspendu', 0); return false }
  if (!d.contains('atheria_portage_sol')) d.putDouble('atheria_portage_sol', p.y)
  if (p.y - d.getDouble('atheria_portage_sol') > 1.3) return true
  var vy = p.getDeltaMovement().y()
  var n = Math.abs(vy) < 0.03 ? d.getInt('atheria_portage_suspendu') + 1 : 0
  d.putInt('atheria_portage_suspendu', n)
  return n >= 4
}

// pose le porté au sol derrière le porteur, sur un bloc où il ne s'étouffe pas
function atheriaPortagePoser(porteur, raison) {
  var k = String(porteur.uuid), porte = atheriaPortageDe(porteur)
  delete PORTAGE.liens[k]
  var server = porteur.server
  atheriaPortageSaut(porteur, false)
  atheriaPortageCommande(server, 'effect clear ' + porteur.username + ' minecraft:slowness')
  porteur.sendData('atheria_portage', { etat: 'fin' })
  if (!porte) return
  porte.sendData('atheria_portage', { etat: 'fin' })
  if (atheriaMemeJoueur(porte.getVehicle(), porteur)) porte.stopRiding()
  // encore à terre : First Aid reprend sa pose dès le prochain tick ; relevé entre-temps : plus personne ne la rendrait
  try { if (!atheriaATerre(porte)) porte.setForcedPose(null) } catch (e) { }
  atheriaPortageSynchro(porteur)
  if (String(porte.level.dimension) == String(porteur.level.dimension)) {
    var yaw = (typeof lcRegard === 'function' ? lcRegard(porteur)[0] : porteur.getYaw()) * Math.PI / 180
    var x = porteur.x + Math.sin(yaw) * 0.9, z = porteur.z - Math.cos(yaw) * 0.9, y = porteur.y
    var BP = Java.loadClass('net.minecraft.core.BlockPos')
    var lvl = porteur.level, pos = BP.containing(x, y, z)
    if (!lvl.getBlockState(pos).getCollisionShape(lvl, pos).isEmpty() || !lvl.getBlockState(pos.above()).getCollisionShape(lvl, pos.above()).isEmpty()) { x = porteur.x; z = porteur.z }
    // porteur en l'air (échelle, saut, parkour) : le porté est posé à son dernier appui au sol, pas lâché dans le vide
    var sol = porteur.persistentData.getDouble('atheria_portage_sol')
    if (!porteur.onGround() && porteur.persistentData.contains('atheria_portage_sol') && sol < y && y - sol < 6) { x = porteur.x; z = porteur.z; y = sol }
    porte.teleportTo(x, y, z)
  }
  if (raison) atheriaHudAction(porteur, 'minecraft:leather_chestplate', raison, 'ambre')
  console.info('[Atheria portage] ' + porteur.username + ' pose ' + porte.username + (raison ? ' (' + raison + ')' : ''))
}

// prendre : accroupi, main vide, clic droit sur un joueur à terre
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', event => {
  try {
    var p = event.getEntity(), t = event.getTarget()
    if (p.level.isClientSide() || String(event.getHand()) != 'MAIN_HAND') return
    if (!t || !t.isPlayer() || !p.isShiftKeyDown() || !p.getMainHandItem().isEmpty()) return
    if (String(p.getOffhandItem().id).indexOf('firstaid:') == 0) return   // soin en main gauche : First Aid s'en charge
    if (!atheriaATerre(t)) return
    if (atheriaPortagePrendre(p, t)) event.setCanceled(true)
  } catch (e) {
    console.error('[Atheria portage] prise : ' + e)
  }
})

// bêta 20/12 « le porteur ne réussit pas à porter la personne à tous les coups » : à terre, le joueur est couché (boîte
// de 0,6 bloc de haut) et le clic tombe souvent sur le bloc sous lui. Un clic droit accroupi, main vide, sur un bloc à
// moins de 2,5 blocs d'un joueur à terre le prend aussi (le plus proche du bloc visé).
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', event => {
  try {
    var p = event.getEntity()
    if (p.level.isClientSide() || String(event.getHand()) != 'MAIN_HAND') return
    if (!p.isShiftKeyDown() || !p.getMainHandItem().isEmpty() || PORTAGE.liens[String(p.uuid)]) return
    if (String(p.getOffhandItem().id).indexOf('firstaid:') == 0) return
    var b = event.getPos(), cible = null, best = 6.25
    p.level.getPlayers().forEach(q => {
      if (atheriaMemeJoueur(q, p) || q.isPassenger() || p.distanceToSqr(q) > 16) return
      var d = q.distanceToSqr(b.x + 0.5, b.y + 1, b.z + 0.5)
      if (d <= best && atheriaATerre(q)) { best = d; cible = q }
    })
    if (cible && atheriaPortagePrendre(p, cible)) event.setCanceled(true)
  } catch (e) {
    console.error('[Atheria portage] prise au sol : ' + e)
  }
})

// mains prises : pas de tir ni de coup
NativeEvents.onEvent('com.tacz.guns.api.event.common.GunShootEvent', event => {
  var p = event.getShooter()
  if (!p || !p.isPlayer() || p.level.isClientSide() || !PORTAGE.liens[String(p.uuid)]) return
  event.setCanceled(true)
  atheriaHudAction(p, 'minecraft:leather_chestplate', 'Tu as les mains prises : pose-le d\'abord.', 'ambre')
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AttackEntityEvent', event => {
  var p = event.getEntity()
  if (!p || p.level.isClientSide() || !PORTAGE.liens[String(p.uuid)]) return
  event.setCanceled(true)
})

// porté : sa boîte de passager dépasse au-dessus du porteur (tête vers 3,4 blocs). Sous un plafond bas, une porte ou
// un tunnel, le jeu le croirait dans le mur et l'étoufferait : pas de dégât d'étouffement tant qu'il est porté
// (25/12 : getMsgId() n'existe pas pour KubeJS, l'erreur était avalée et le porté étouffait quand même ; type().msgId())
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var e = event.getEntity()
    if (!e || !e.isPlayer() || e.level.isClientSide()) return
    var v = e.getVehicle()
    if (!v || !v.isPlayer() || String(event.getSource().type().msgId()) != 'inWall') return
    event.setCanceled(true)
  } catch (err) { }
})

// Bêta 20/12 « la POV du porté lag en permanence, n'est pas du tout fluide ». Cause : à chaque tick, First Aid choisit la
// pose du joueur à terre selon la place autour de lui (allongé s'il y a 1,4 bloc de large de libre, accroupi sinon). Porté,
// il passe sans arrêt près d'un mur, sous une porte ou des feuilles : la pose alternait, donc la hauteur de ses yeux aussi
// (0,4 puis 1,27 bloc), et sa caméra sautait ; pour les autres, son corps basculait sur le dos du porteur. Tant qu'il est
// porté, la pose reste « debout » : c'est le client qui le couche en travers des épaules (client_scripts : même règle).
var PORTAGE_POSE = null
function atheriaPortagePose(server) {
  var ks = Object.keys(PORTAGE.liens)
  if (!ks.length) return
  if (!PORTAGE_POSE) PORTAGE_POSE = Java.loadClass('net.minecraft.world.entity.Pose').STANDING
  var UUID = Java.loadClass('java.util.UUID')
  ks.forEach(k => {
    try {
      var porte = server.getPlayerList().getPlayer(UUID.fromString(PORTAGE.liens[k]))
      if (porte && porte.isPassenger() && atheriaATerre(porte)) porte.setForcedPose(PORTAGE_POSE)
    } catch (e) { }
  })
}

ServerEvents.tick(event => {
  var server = event.server
  atheriaPortagePose(server)
  if (server.tickCount % PORTAGE.periode != 3) return
  // porteurs en cours
  Object.keys(PORTAGE.liens).forEach(k => {
    var UUID = Java.loadClass('java.util.UUID')
    var porteur = server.getPlayerList().getPlayer(UUID.fromString(k))
    var porte = server.getPlayerList().getPlayer(UUID.fromString(PORTAGE.liens[k]))
    if (!porteur) { delete PORTAGE.liens[k]; if (porte && porte.isPassenger()) porte.stopRiding(); return }
    var raison = null
    // l'état du porteur passe avant : à terre ou en véhicule, le jeu le décroche déjà de son dos
    if (!porte) raison = 'Il n\'est plus là.'
    else if (!porte.isAlive()) raison = 'Il n\'a pas tenu.'
    else if (!porteur.isAlive() || atheriaATerre(porteur)) raison = 'Tu t\'effondres : il glisse de ton dos.'
    else if (porteur.isPassenger()) raison = 'Tu le poses pour monter.'
    else if (!atheriaMemeJoueur(porte.getVehicle(), porteur)) raison = ''
    else if (!atheriaATerre(porte)) raison = 'Il revient à lui : tu le poses.'
    else if (porteur.onClimbable()) raison = 'Impossible de grimper en le portant : tu le poses.'
    else if (porteur.isSleeping()) raison = 'Tu le poses pour dormir.'
    else if (atheriaPortageGrimpe(porteur)) raison = 'Impossible de grimper en le portant : tu le poses.'
    else if (porteur.isInWater() && porteur.isUnderWater()) raison = 'Trop profond pour le porter.'
    else if (typeof atheriaCineProtege === 'function' && (atheriaCineProtege(porteur) || atheriaCineProtege(porte))) raison = ''
    if (raison !== null) { atheriaPortagePoser(porteur, raison); return }
    // poser : accroupi 1,5 s
    var d = porteur.persistentData, n = porteur.isShiftKeyDown() ? d.getInt('atheria_portage_accroupi') + PORTAGE.periode : 0
    d.putInt('atheria_portage_accroupi', n)
    if (n >= PORTAGE.poserTicks) { atheriaPortagePoser(porteur, ''); return }
    if (n > 0) atheriaHudAction(porteur, 'minecraft:leather_chestplate', 'Tu le poses...', '', n / PORTAGE.poserTicks)
    if (server.tickCount % 40 < PORTAGE.periode) porteur.potionEffects.add('minecraft:slowness', 60, PORTAGE.lenteur, false, false)
    porteur.setSprinting(false)
  })
  // astuce : un joueur debout, main vide, près d'un joueur à terre que personne ne porte
  // Mika 6/12 « la touche pour porter le joueur ne s'affiche pas » : montrée en continu tant qu'on est à côté
  // (avant : une fois toutes les 20 s, 4 blocs, main vide seulement), et le joueur à terre sait qu'on peut le porter
  if (server.tickCount % 20 != 3) return
  server.players.forEach(p => {
    if (!p.isAlive() || PORTAGE.liens[String(p.uuid)]) return
    if (atheriaATerre(p)) {
      if (!p.isPassenger() && server.tickCount % 200 == 3) p.sendData('atheria_portage', { etat: 'a_terre' })
      return
    }
    var r2 = PORTAGE.rayonAstuce * PORTAGE.rayonAstuce, cible = null
    p.level.getPlayers().forEach(q => { if (!cible && !atheriaMemeJoueur(q, p) && !q.isPassenger() && q.distanceToSqr(p) <= r2 && atheriaATerre(q)) cible = q })
    if (!cible) return
    var d = p.persistentData
    if (Date.now() - d.getLong('atheria_portage_astuce') < 2500) return
    d.putLong('atheria_portage_astuce', Date.now())
    // texte avec les touches du joueur : le client remplace {sneak} et {use} par ses vraies touches
    p.sendData('atheria_portage', { etat: 'astuce', nom: String(cible.username), refus: atheriaPortageRefus(p, cible), main: p.getMainHandItem().isEmpty() ? 1 : 0 })
  })
})

// mort de l'un des deux : le message juste, avant que la réapparition ne brouille l'état
EntityEvents.death(event => {
  try {
    var e = event.entity
    if (!e || !e.isPlayer()) return
    var k = String(e.uuid)
    if (PORTAGE.liens[k]) { atheriaPortagePoser(e, ''); return }
    Object.keys(PORTAGE.liens).forEach(c => {
      if (PORTAGE.liens[c] != k) return
      var porteur = e.server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(c))
      if (porteur) atheriaPortagePoser(porteur, 'Il n\'a pas tenu.')
      else delete PORTAGE.liens[c]
    })
  } catch (err) { console.error('[Atheria portage] mort : ' + err) }
})

PlayerEvents.loggedOut(event => {
  var p = event.player, k = String(p.uuid)
  if (PORTAGE.liens[k]) atheriaPortagePoser(p, '')
  // porté qui part : on retrouve son porteur par le lien (sa monture est déjà retirée à ce moment)
  Object.keys(PORTAGE.liens).forEach(c => {
    if (PORTAGE.liens[c] != k) return
    var porteur = p.server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(c))
    if (porteur) atheriaPortagePoser(porteur, 'Il n\'est plus là.')
    else delete PORTAGE.liens[c]
  })
})

// changement de monde : la monture saute de toute façon
PlayerEvents.respawned(event => {
  var p = event.player
  if (PORTAGE.liens[String(p.uuid)]) atheriaPortagePoser(p, '')
})

// une cinématique qui commence pose tout de suite (appelée aussi par atheria_cinematiques_protection.js si présent)
function atheriaPortageLibrer(p) {
  if (PORTAGE.liens[String(p.uuid)]) atheriaPortagePoser(p, '')
  var porteur = atheriaPorteur(p)
  if (porteur) atheriaPortagePoser(porteur, '')
}

ServerEvents.loaded(event => { PORTAGE.liens = {} })
// sécurité : un ancien modificateur (version d'essai, arrêt brutal) ne reste jamais
PlayerEvents.loggedIn(event => { atheriaPortageSaut(event.player, false) })

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, Arg = event.arguments
  event.register(Commands.literal('atheria_portage').requires(s => s.hasPermission(2))
    .then(Commands.literal('prendre').then(Commands.argument('porteur', Arg.PLAYER.create(event)).then(Commands.argument('porte', Arg.PLAYER.create(event))
      .executes(ctx => atheriaPortagePrendre(Arg.PLAYER.getResult(ctx, 'porteur'), Arg.PLAYER.getResult(ctx, 'porte')) ? 1 : 0))))
    .then(Commands.literal('poser').then(Commands.argument('porteur', Arg.PLAYER.create(event))
      .executes(ctx => { atheriaPortagePoser(Arg.PLAYER.getResult(ctx, 'porteur'), ''); return 1 })))
    .then(Commands.literal('etat').executes(ctx => { console.info('[Atheria portage] liens ' + JSON.stringify(PORTAGE.liens)); return 1 })))
})
