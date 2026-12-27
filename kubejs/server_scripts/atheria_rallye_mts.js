// Atheria - rallye de la RN1 : tout ce qui touche au mod de véhicules (Immersive Vehicles 24) est rangé ici.
// Le reste du rallye (atheria_live_rallye.js, atheria_rallye_bonus.js) ne parle au mod que par ces fonctions.
//
// Ce qui a été mesuré au banc le 11/12 et qui explique les choix :
//  - vitesse réelle (blocs par seconde) = v.velocity × 7 ;
//  - le V8 « enginefordfe428 » est une boîte manuelle : sans aide, un joueur qui garde la touche avancer reste en
//    première. rmtsBoite passe les rapports à sa place ;
//  - ambulance, camion et bus plafonnent à 60 km/h avec leur diesel d'origine : toutes les voitures de course
//    reçoivent le même V8 ;
//  - une voiture marquée « créative » ne consomme rien et ne s'use pas, mais le mod retire la marque dès qu'un
//    passager change de siège : rmtsEntretien la repose à chaque tick et refait le plein par sécurité ;
//  - les champs des classes mères du véhicule ne sont pas visibles des scripts : frein et frein à main passent par
//    getOrCreateVariable('brake' / 'p_brake').
var RMTS = {
  c: null,
  K: 7,
  pack: 'atheriavh',
  moteur: 'enginefordfe428',
  cle: 'atheria_rallye_vehicules',  // liste des voitures posées par le rallye (pour ne jamais en laisser sur la carte)
  marque: 'atheria_epreuve'         // variable à 1 sur chaque voiture posée, gardée avec elle sur le disque
}

function rmtsC() {
  if (RMTS.c) return RMTS.c
  RMTS.c = {
    WW: Java.loadClass('mcinterface1211.WrapperWorld'),
    WP: Java.loadClass('mcinterface1211.WrapperPlayer'),
    Phys: Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics'),
    Tank: Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank'),
    Roue: Java.loadClass('minecrafttransportsimulator.entities.instances.PartGroundDevice'),
    Siege: Java.loadClass('minecrafttransportsimulator.entities.instances.PartSeat'),
    Pack: Java.loadClass('minecrafttransportsimulator.packloading.PackParser'),
    P3: Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D'),
    Reglages: Java.loadClass('minecrafttransportsimulator.systems.ConfigSystem'),
    Interfaces: Java.loadClass('minecrafttransportsimulator.mcinterface.InterfaceManager'),
    Mouvement: Java.loadClass('minecrafttransportsimulator.packets.instances.PacketVehicleServerMovement'),
    UUID: Java.loadClass('java.util.UUID'),
    Nbt: Java.loadClass('net.minecraft.nbt.CompoundTag')
  }
  return RMTS.c
}

function rmtsMonde(server) { return rmtsC().WW.getWrapperFor(server.overworld()) }
function rmtsVar(v, nom) { return v.getOrCreateVariable(nom) }
function rmtsMoteur(v) { return v.engines.size() ? v.engines.get(0) : null }
function rmtsVitesse(v) { return v.velocity * RMTS.K }
function rmtsId(v) { return '' + v.uniqueUUID }

// direction du capot dans le plan : { x, z } de longueur 1
function rmtsCap(v) {
  var h = new (rmtsC().P3)(0, 0, 1)
  h.rotate(v.orientation)
  var n = Math.sqrt(h.x * h.x + h.z * h.z) || 1
  return { x: h.x / n, z: h.z / n }
}

// ---------- liste des voitures du rallye, gardée par le serveur ----------
// Chaque voiture posée est notée « identifiant:x:z ». Tant qu'une voiture notée existe encore après l'épreuve,
// rmtsPurger la cherche (en chargeant son chunk s'il le faut) et la retire.
function rmtsListe(server) {
  var brut = String(server.persistentData.getString(RMTS.cle) || '')
  return brut ? brut.split(';').filter(x => x) : []
}
function rmtsListeEcrire(server, l) {
  if (l.length) server.persistentData.putString(RMTS.cle, l.join(';'))
  else server.persistentData.remove(RMTS.cle)
}
function rmtsNoter(server, v) {
  var id = rmtsId(v), l = rmtsListe(server).filter(x => x.split(':')[0] != id)
  l.push(id + ':' + Math.floor(v.position.x) + ':' + Math.floor(v.position.z))
  rmtsListeEcrire(server, l)
}
function rmtsOublier(server, id) {
  rmtsListeEcrire(server, rmtsListe(server).filter(x => x.split(':')[0] != id))
}
// Dernière position connue d'une voiture notée : c'est là que rmtsPurger ira la chercher si son chunk s'est déchargé.
function rmtsNoterPos(server, id, x, z) {
  var l = rmtsListe(server), vu = false
  l = l.map(ligne => { if (ligne.split(':')[0] != id) return ligne; vu = true; return id + ':' + Math.floor(x) + ':' + Math.floor(z) })
  if (!vu) l.push(id + ':' + Math.floor(x) + ':' + Math.floor(z))
  rmtsListeEcrire(server, l)
}

function rmtsTrouver(server, id) {
  try {
    var v = rmtsMonde(server).getEntity(rmtsC().UUID.fromString(id))
    return v != null && v.isValid ? v : null
  } catch (e) { return null }
}

// ---------- poser, placer, retirer ----------
// lacet : 0 = capot vers +z, comme les angles du mod. Renvoie le véhicule, moteur V8 en place, plein fait, frein à main serré.
function rmtsPoser(server, modele, sub, x, y, z, lacet, pack) {
  var c = rmtsC(), w = rmtsMonde(server)
  var objet = c.Pack.getItem(pack || RMTS.pack, modele, sub)
  if (objet == null) throw new Error('véhicule inconnu : ' + (pack || RMTS.pack) + ':' + modele + sub)
  var v = new c.Phys(w, null, objet, null)
  v.position.set(x, y, z); v.prevPosition.set(x, y, z)
  v.orientation.setToAngles(new c.P3(0, lacet, 0)); v.prevOrientation.set(v.orientation)
  v.motion.set(0, 0, 0); v.prevMotion.set(v.motion)
  w.spawnEntity(v)
  v.addPartsPostAddition(null, null)
  rmtsMoteurPoser(v)
  rmtsVar(v, 'p_brake').setTo(1, true)
  rmtsVar(v, RMTS.marque).setTo(1, false)
  v.isCreative = true
  rmtsPlein(v)
  rmtsNoter(server, v)
  rmtsEveil(v, true)
  return v
}

// Voiture de l'épreuve : jamais mise en sommeil par atheria_correctifs (à partir du 1.0.16), pour que l'épreuve la retrouve
// toujours par son identifiant, comme avant ce sommeil. Endormie, sans équipage et hors de portée de tout joueur, elle se
// décharge avec son tronçon (banc 23/12 : introuvable 20 s après la déconnexion de son pilote, retrouvée à son retour ;
// éveillée, trouvée pendant toute l'absence). Rien n'est gardé au redémarrage (rmtsPurger retire alors les voitures restées).
// Sans ce mod : sans effet.
function rmtsEveil(v, oui) {
  try {
    var e = Java.loadClass('fr.atheria.correctifs.SommeilVehicules').EVEILLES
    if (oui) e.add(v.uniqueUUID); else e.remove(v.uniqueUUID)
  } catch (err) { }
}

// Le moteur de course : celui que le modèle porte d'origine (le V8 pour les voitures de la maison ; les sportives du
// catalogue gardent le leur, qui tient sous leur capot et a son propre bruit : le V8 dépassait de leur carrosserie).
function rmtsMoteurPoser(v) {
  var c = rmtsC(), defs = v.definition.parts, emp = -1
  for (var i = 0; i < defs.size(); i++) if (String(defs.get(i).types).indexOf('engine') >= 0) emp = i
  if (emp < 0) return false
  if (v.partsInSlots.get(emp) != null) return true
  var origine = defs.get(emp).defaultPart
  var nom = origine != null ? String(origine).split(':') : ['mtsofficialpack', RMTS.moteur]
  v.addPartFromStack(c.Pack.getItem(nom[0], nom[1]).getNewStack(null), null, emp, true, false)
  return true
}

// Portières des sportives : ouvertes au paddock (le siège se prend d'un seul clic, portière fermée il en faut deux),
// refermées pour la course. Les voitures de la maison n'ont pas ces variables : sans effet sur elles.
function rmtsPortes(v, ouvertes) {
  ['doorleft', 'doorright', 'doorrleft', 'doorrright'].forEach(nom => {
    var x = rmtsVar(v, nom)
    if ((x.currentValue > 0) != ouvertes) x.setTo(ouvertes ? 1 : 0, true)
  })
}

// Le plein, avec le carburant du moteur (essence, ou électricité pour une voiture électrique)
function rmtsPlein(v) {
  try {
    var c = rmtsC(), niveau = v.fuelTank.getFluidLevel(), max = v.fuelTank.getMaxLevel(), m = rmtsMoteur(v)
    var carburant = m != null ? String(m.definition.engine.fuelType) : 'gasoline'
    if (niveau < max * 0.5) v.fuelTank.fill(carburant, c.Tank.WILDCARD_FLUID_MOD, max - niveau, true)
  } catch (e) { }
}

// Pose le véhicule à un endroit, à l'arrêt, dans un axe donné. Les joueurs assis suivent.
function rmtsPlacer(v, x, y, z, lacet) {
  var c = rmtsC()
  // Le mod n'envoie aux joueurs que des déplacements (écarts), jamais une position entière : sans l'écart ci-dessous, la
  // voiture reste à l'ancienne place sur l'écran des joueurs, à 25 blocs de sa vraie place (essai PC du 13/12).
  var ecart = new c.P3(x - v.position.x, y - v.position.y, z - v.position.z)
  var avant = v.orientation.convertToAngles().copy()
  v.position.set(x, y, z); v.prevPosition.set(x, y, z)
  v.motion.set(0, 0, 0); v.prevMotion.set(0, 0, 0)
  v.orientation.setToAngles(new c.P3(0, lacet, 0)); v.prevOrientation.set(v.orientation)
  try {
    var tour = v.orientation.convertToAngles().copy().subtract(avant).clamp180()
    v.addToServerDeltas(ecart, tour, 0)
    c.Interfaces.packetInterface.sendToAllClients(new c.Mouvement(v, ecart, tour, 0))
  } catch (e) { console.error('[Atheria rallye] position envoyée aux joueurs : ' + e) }
}

// Retire une voiture pour de bon. Le mod ne retire l'entité Minecraft qui la porte qu'au tick suivant : si le chunk se
// décharge entre-temps (équipage téléporté au même instant), la voiture est enregistrée avec le chunk et revient au
// prochain chargement. L'entité porteuse est donc retirée ici, tout de suite.
function rmtsDetruire(server, v) {
  var id = rmtsId(v), x = v.position.x, y = v.position.y, z = v.position.z
  rmtsEveil(v, false)
  try { rmtsSieges(v).forEach(s => { if (s.rider != null) s.removeRider() }) } catch (e) { }
  try {
    var c = rmtsC()
    server.overworld().getEntitiesWithin(AABB.of(x - 8, y - 8, z - 8, x + 8, y + 8, z + 8)).forEach(e => {
      rmtsOterMonture(e)   // siège d'un passager encore à bord à l'instant du retrait
      if (('' + e.getType()) != 'mts:builder_existing') return
      if (('' + e.saveWithoutId(new c.Nbt()).getString('uniqueUUID')) == id) e.discard()
    })
  } catch (e) { console.warn('[Atheria rallye] retrait de l\'entité d\'une voiture : ' + e) }
  try { if (v.isValid) v.remove() } catch (e) { console.warn('[Atheria rallye] retrait d\'une voiture : ' + e) }
}

function rmtsRetirer(server, v) {
  if (v == null) return
  var id = rmtsId(v)
  rmtsDetruire(server, v)
  rmtsOublier(server, id)
}

// La liste du serveur ne suffit pas : après une coupure, ou pour une voiture restée introuvable 3 fois, elle n'y est
// plus, et la voiture restait sur la carte pour toujours (PC 24/12 : une berline d'un ancien essai sur la première case
// de la grille, la n° 1 posée dessus, perchée à 37 degrés jusqu'au feu vert). La marque, elle, suit la voiture.
function rmtsMarquee(v) { return v.containsVariable(RMTS.marque) && rmtsVar(v, RMTS.marque).currentValue > 0 }

// Retire toute voiture d'épreuve chargée que l'épreuve en cours ne connaît pas (garder : identifiants à laisser).
function rmtsBalayer(server, garder) {
  var l = []
  rmtsMonde(server).getEntitiesExtendingType(rmtsC().Phys).forEach(v => { if (v.isValid && rmtsMarquee(v) && !(garder && garder[rmtsId(v)])) l.push(v) })
  l.forEach(v => rmtsDetruire(server, v))
  return l.length
}

// Premier véhicule à l'arrêt, hors de garder, dont l'emprise au sol touche le rectangle de demi-côtés lx, lz autour de
// ce point (une voiture de joueur garée là, même en travers ou à cheval sur la case) ; null s'il n'y en a pas.
// Un véhicule qui roule ne fait que passer : il ne compte pas.
function rmtsEtranger(server, x, y, z, lx, lz, garder) {
  var trouve = null
  rmtsMonde(server).getEntitiesExtendingType(rmtsC().Phys).forEach(v => {
    if (trouve != null || !v.isValid || v.velocity > 0.05 || (garder && garder[rmtsId(v)])) return
    var b = v.encompassingBox   // demi-côtés à 0 tant que le véhicule n'a pas vécu un tick : il compte alors par son centre
    if (Math.abs(v.position.x - x) < lx + b.widthRadius && Math.abs(v.position.z - z) < lz + b.depthRadius && Math.abs(v.position.y - y) < 4) trouve = v
  })
  return trouve
}

// Après l'épreuve (ou au démarrage du serveur) : retire toute voiture encore notée, puis toute voiture marquée. Une voiture introuvable est
// cherchée trois fois, son chunk chargé de force entre-temps, puis oubliée. À appeler toutes les 2 secondes tant que
// la liste n'est pas vide. Renvoie le nombre de voitures encore attendues.
// Un essai ne compte que s'il pouvait réussir : un joueur en ligne et le chunk actif. Sans personne en ligne, le serveur
// ne relit pas les entités d'un chunk chargé de force : après une coupure, la purge du redémarrage abandonnait en
// 6 secondes et les voitures du paddock restaient garées sur la carte (banc, 24/12).
function rmtsPurger(server, garder) {
  var l = rmtsListe(server), reste = [], level = server.overworld(), quelquUn = server.players.size() > 0
  l.forEach(ligne => {
    var m = ligne.split(':'), id = m[0], x = +m[1], z = +m[2], essais = +(m[3] || 0)
    if (garder && garder[id]) { reste.push(ligne); return }
    var v = rmtsTrouver(server, id)
    var cx = x >> 4, cz = z >> 4
    if (v != null) {
      rmtsDetruire(server, v)
      server.runCommandSilent('forceload remove ' + (cx * 16) + ' ' + (cz * 16))
      return
    }
    if (essais >= 3) { server.runCommandSilent('forceload remove ' + (cx * 16) + ' ' + (cz * 16)); return }
    server.runCommandSilent('forceload add ' + (cx * 16) + ' ' + (cz * 16))
    reste.push(id + ':' + x + ':' + z + ':' + (essais + (quelquUn && level.isPositionEntityTicking(new ATHERIA_BP(x, 64, z)) ? 1 : 0)))
  })
  rmtsListeEcrire(server, reste)
  rmtsBalayer(server, garder)
  return reste.length
}

// ---------- sièges ----------
// Sièges du véhicule, celui du pilote en premier
function rmtsSieges(v) {
  var c = rmtsC(), l = []
  for (var i = 0; i < v.allParts.size(); i++) {
    var s = v.allParts.get(i)
    if (!(s instanceof c.Siege)) continue
    if (s.placementDefinition.isController) l.unshift(s); else l.push(s)
  }
  return l
}

// Siège MTS auquel le joueur est attaché, ou null. Attention : après une reconnexion, le mod rattache le joueur à son
// ancien siège même si quelqu'un d'autre l'occupe depuis. rmtsSiegeDe ne renvoie donc que le siège dont il est bien
// le passager enregistré, et défait au passage ce rattachement fantôme.
function rmtsLien(p) {
  try {
    var b = p.getVehicle()
    if (b == null || ('' + b.getType()).indexOf('mts') < 0) return null
    var s = b.entity
    return s != null && s.vehicleOn != null ? s : null
  } catch (e) { return null }
}

function rmtsEstPassager(s, p) {
  try { return s.rider != null && !!s.rider.isValid() && ('' + s.rider.getID()) == ('' + p.getStringUuid()) } catch (e) { return false }
}

// Détache le joueur de sa monture sans toucher au siège qu'elle désigne (il peut être occupé par un autre), et vide
// la mémoire du mod pour ce joueur : sans ça, la prochaine mise en place échoue sur une attache qui n'existe plus.
function rmtsDetacher(p) {
  var b = null
  try { b = p.getVehicle(); if (b != null && ('' + b.getType()).indexOf('mts') >= 0) b.entity = null } catch (e) { }
  try { rmtsC().WP.getWrapperFor(p).setRiding(null) } catch (e) { try { p.stopRiding() } catch (e2) { } }
  rmtsOterMonture(b)
}

// La monture quittée (l'entité « siège » du mod) se retire d'elle-même au tick suivant, sauf si son tronçon cesse de tourner
// avant (joueur téléporté dans la foulée) ou si elle vient d'être détachée : elle restait alors dans le monde, et le mod
// la signalait en erreur au rechargement du tronçon (« Found a seat not linked to an entity », 14 à 20 par course, banc 23/12).
function rmtsOterMonture(b) {
  try { if (b != null && ('' + b.getType()) == 'mts:builder_seat' && b.getPassengers().isEmpty()) b.discard() } catch (e) { }
}

function rmtsSiegeDe(p) {
  var s = rmtsLien(p)
  if (s == null) return null
  if (rmtsEstPassager(s, p)) return s
  rmtsDetacher(p)   // attache fantôme : on la retire sans déloger le vrai occupant
  return null
}

// Place du joueur dans ce véhicule : 0 = volant, 1 et plus = autres sièges, -1 = pas à bord
function rmtsPlace(v, p) {
  var s = rmtsSiegeDe(p)
  if (s == null) return -1
  var sieges = rmtsSieges(v), id = rmtsId(s)
  for (var i = 0; i < sieges.length; i++) if (rmtsId(sieges[i]) == id) return i
  return -1
}

// Libère un siège dont le passager enregistré n'est plus vraiment assis dessus (déconnexion, attache perdue)
function rmtsLibererSiege(s) {
  if (s.rider == null) return
  var ok = false
  try {
    var w = s.rider
    if (w.isValid()) { var r = w.getEntityRiding(); ok = r != null && rmtsId(r) == rmtsId(s) }
  } catch (e) { }
  if (!ok) { try { s.removeRider() } catch (e) { try { s.rider = null } catch (e2) { } } }
}

// Assoit le joueur à la place k (0 = volant). Vrai si c'est fait ou s'il y était déjà.
function rmtsAsseoir(v, p, k) {
  var c = rmtsC(), sieges = rmtsSieges(v)
  if (k >= sieges.length) return false
  var but = sieges[k], actuel = rmtsSiegeDe(p)
  if (actuel != null && rmtsId(actuel) == rmtsId(but)) return true
  if (actuel != null) { try { actuel.removeRider() } catch (e) { } }
  if (but.rider != null) { try { but.removeRider() } catch (e) { } }
  rmtsDetacher(p)
  return !!but.setRider(c.WP.getWrapperFor(p), true)
}

function rmtsFaireDescendre(p) {
  var b = p.getVehicle(), s = rmtsSiegeDe(p)
  if (s != null) { try { s.removeRider() } catch (e) { } }
  else rmtsDetacher(p)
  rmtsOterMonture(b)
}

// ---------- état de marche ----------
// Chaque tick, pour une voiture de course : rien ne se consomme, rien ne s'use, rien ne casse.
function rmtsEntretien(v, tick) {
  v.isCreative = true
  if (tick % 20) return
  rmtsPlein(v)
  try { if (v.damageVar.currentValue > 0) v.damageVar.setTo(0, true) } catch (e) { }
  // chaque pièce a sa propre santé (le moteur : 100), que les coups reçus entament aussi. Moteur cassé, la voiture
  // roulait encore sur sa lancée, puis ne repartait plus après un arrêt : remise sur la route toutes les 7 s jusqu'à
  // la fin (banc, 24/12 : 1 voiture sur 12, puis reproduit en cassant le moteur à la main)
  try {
    for (var i = 0; i < v.allParts.size(); i++) { var piece = v.allParts.get(i); if (piece.damageVar.currentValue > 0) piece.damageVar.setTo(0, true) }
  } catch (e) { }
  var m = rmtsMoteur(v)
  if (m == null) { rmtsMoteurPoser(v); return }
  try {
    if (m.hoursVar.currentValue > 0) m.hoursVar.setTo(0, true)
    if (m.temp > 95) m.temp = 95
  } catch (e) { }
}

// Au point mort d'abord : calé ou noyé sur un rapport engagé, le moteur ne repart pas, le démarreur ne suffit pas à
// entraîner les roues (banc, 25/12 : calé en 4e, aucun redémarrage ; au point mort, 1 s). Une voiture tombée à l'eau était
// remise sur la route moteur mort, toutes les 7 s jusqu'à la fin (un Range Rover, 34 remises d'affilée).
function rmtsDemarrer(v) {
  var m = rmtsMoteur(v)
  if (m == null || m.running) return
  if (m.currentGearVar.currentValue != 0) m.shiftNeutral()
  m.autoStartEngine()
}

// Moteur sous l'eau : il s'arrête et ne peut pas repartir tant que la voiture y est
function rmtsNoyee(v) { try { return !!rmtsMoteur(v).isInLiquid() } catch (e) { return false } }

// Contact coupé : le moteur s'arrête de lui-même (voitures exposées au podium : ni bruit de ralenti, ni fumée d'échappement)
function rmtsCouper(v) {
  var m = rmtsMoteur(v)
  if (m != null) m.magnetoVar.setTo(0, true)
}

function rmtsFreinMain(v, serre) { rmtsVar(v, 'p_brake').setTo(serre ? 1 : 0, true) }

// Voiture tenue à l'arrêt (grille, pilote absent) : frein à main, pied levé
// Tenue sur place sans toucher au pied du pilote : frein à main et point mort (une boîte automatique monte ses rapports
// à l'arrêt dès que le pilote accélère, et la voiture repartait en 3e). rmtsBoite rengage la première dès que la voiture est lâchée.
function rmtsTenir(v) {
  rmtsFreinMain(v, true)
  var m = rmtsMoteur(v)
  if (m != null && m.currentGearVar.currentValue != 0) m.shiftNeutral()
}
function rmtsImmobiliser(v) {
  rmtsFreinMain(v, true)
  if (v.throttleVar.currentValue > 0) v.throttleVar.setTo(0, true)
}

// Boîte automatique : monte à 82 % du régime sûr, descend à 38 % (ou tout de suite si la voiture est presque arrêtée). Ne touche qu'aux rapports avant, pour laisser la
// marche arrière au pilote. etat.att = temps de repos entre deux passages ; etat.rapportMax = bride d'un effet.
function rmtsBoite(v, etat) {
  var m = rmtsMoteur(v)
  if (m == null || !m.running) return
  var g = m.currentGearVar.currentValue
  // au feu vert et après une remise sur la route, la première s'engage dès que le pilote accélère
  if (g == 0 && v.throttleVar.currentValue > 0.25) {
    var cap = rmtsCap(v)
    if (rmtsVitesse(v) < 1 || v.motion.x * cap.x + v.motion.z * cap.z > 0) m.shiftUp()   // jamais en roulant à reculons : le mod refuse, avec un craquement
    return
  }
  if (g < 1 || m.definition.engine.isAutomatic) return   // une boîte automatique d'origine passe ses rapports seule
  etat.att = (etat.att || 0) - 1
  if (etat.att > 0) return
  var d = m.definition.engine, nb = d.gearRatios.size() - 2, max = Math.min(nb, etat.rapportMax || 99)
  if (g > max) { m.shiftDown(); etat.att = 12; return }
  // presque à l'arrêt sur un grand rapport (choc, remise sur la route) : on redescend tout de suite, sans attendre le régime
  if (g > 1 && rmtsVitesse(v) < 2.5) { m.shiftDown(); etat.att = 4; return }
  if (m.rpm > d.maxSafeRPM * 0.82 && g < max) { m.shiftUp(); etat.att = 25 }
  else if (m.rpm < d.maxSafeRPM * 0.38 && g > 1) { m.shiftDown(); etat.att = 25 }
}

// Bride : la vitesse réelle ne dépasse pas « plafond » (blocs par seconde). À appeler chaque tick.
function rmtsBrider(v, plafond) {
  var vit = rmtsVitesse(v)
  if (vit > plafond && vit > 0.01) v.motion.scale(Math.max(0.9, plafond / vit))
}

// Poussée : gain de « acc » blocs par seconde chaque seconde, jusqu'à « plafond ». À appeler chaque tick.
function rmtsPousser(v, acc, plafond) {
  if (rmtsVitesse(v) >= plafond) return
  var cap = rmtsCap(v)
  v.motion.add(cap.x * acc / (20 * RMTS.K), 0, cap.z * acc / (20 * RMTS.K))
}

// Freinage garanti : la vitesse au sol baisse d'au moins « dec » blocs par seconde chaque seconde. À appeler chaque tick, pied sur le frein.
function rmtsFreiner(v, dec) {
  var sol = Math.sqrt(v.motion.x * v.motion.x + v.motion.z * v.motion.z) * RMTS.K, cible = Math.max(0, rmtsVitesse(v) - dec / 20)
  if (sol > cible) { v.motion.x *= cible / sol; v.motion.z *= cible / sol }
}

// Pneus à plat (vrai) ou regonflés (faux). C'est l'effet visible ; le ralentissement vient de rmtsBrider.
function rmtsCrever(v, plat) {
  var c = rmtsC()
  for (var i = 0; i < v.allParts.size(); i++) {
    var r = v.allParts.get(i)
    if (r instanceof c.Roue) { try { if (r.flatVar.isActive != plat) r.setFlatState(plat) } catch (e) { } }
  }
}

function rmtsPhares(v, allumes) {
  try { rmtsVar(v, 'headlight').setTo(allumes ? 1 : 0, true); rmtsVar(v, 'running_light').setTo(allumes ? 1 : 0, true) } catch (e) { }
}

// ---------- réglages du mod ----------
// La casse des blocs par les véhicules est coupée pour de bon (Mika, 11/12) : une voiture lancée creusait la route.
// Le serveur l'impose à chaque démarrage, quel que soit son fichier de réglages. La destruction des véhicules dans
// un choc reste le réglage du jeu, sauf pendant le rallye (rmtsIndestructibles).
function rmtsReglages(indestructibles) {
  try {
    var r = rmtsC().Reglages.settings.damage
    if (r.vehicleBlockBreaking.value != false) r.vehicleBlockBreaking.value = false
    var voulu = !indestructibles
    if (r.vehicleDestruction.value != voulu) r.vehicleDestruction.value = voulu
  } catch (e) { console.warn('[Atheria rallye] réglages du mod de véhicules : ' + e) }
}

ServerEvents.loaded(event => { rmtsReglages(false) })

// Jeu figé au volant (PC qui ne répond plus). Le serveur suit un joueur assis grâce aux messages de son jeu ; figé, il n'en
// envoie plus, et ses tronçons ne restent chargés que grâce à ses voisins. Quand ils s'éloignent, le tronçon se décharge
// avec le joueur à bord, le mod le détache à cet instant, et le serveur s'arrêtait pour tout le monde
// (« ConcurrentModificationException », reproduit au banc le 25/12 ; vaut pour tout véhicule du mod, en course ou non). La
// position d'un joueur assis est donc suivie ici, 1 fois par seconde. Un jeu qui répond est déjà suivi : rien à faire pour lui.
ServerEvents.tick(event => {
  if (event.server.tickCount % 20) return
  event.server.players.forEach(p => {
    try {
      var b = p.getVehicle()
      if (b == null || ('' + b.getType()).indexOf('mts:') != 0) return
      var s = p.getLastSectionPos()
      if (s.x() != Math.floor(p.x / 16) || s.z() != Math.floor(p.z / 16)) p.level.getChunkSource().move(p)
    } catch (e) { }
  })
})

// Arrêt du serveur : chacun descend de son véhicule avant que les chunks se déchargent. Un passager encore assis à ce
// moment-là faisait échouer l'arrêt (« Exception stopping the server : Entity is already tracked! »), donc la sauvegarde
// finale du monde (banc, 24/12 : arrêt propre en pleine course, trois faux joueurs à bord).
ServerEvents.unloaded(event => { event.server.players.forEach(p => { try { rmtsFaireDescendre(p) } catch (e) { } }) })
