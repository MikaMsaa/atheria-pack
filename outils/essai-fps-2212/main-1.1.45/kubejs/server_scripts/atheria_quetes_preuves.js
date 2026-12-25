// Atheria - quêtes qui se prouvent en jouant (Mika 18/12, point 7 « Quêtes et fil rouge »).
// Avant, ces quêtes n'avaient qu'une case à cocher dans le livre : un clic suffisait, sans rien faire. Les contrats
// sont répétables chaque jour : c'était 2 filtres ou de l'aura gratuits par jour. Leurs cases sont devenues des
// tâches « custom » (le joueur ne peut plus cliquer) que ce script valide quand le joueur a VRAIMENT fait la chose.
//  - L'épreuve du souffle (ch4) : boire la décoction du Foundi puis rester 30 s dans l'air contaminé SANS masque.
//    Pendant l'effet de la décoction, l'air ne t'empoisonne pas et ne mange pas ton filtre (atheria_air.js).
//  - Le silence utile (contrat) : 90 s d'affilée dans l'air contaminé, ressortir sans avoir tué un seul infecté.
//  - Garde de nuit (contrat) : 5 min au Refuge de Coconi pendant une lune de sang (vraie lune ou événement de l'acte).
//  - Une communauté (survie) : 3 gardes recrutés (épée en main sur un villageois qui t'apprécie, mod Guard Villagers).
var PREUVES = {
  souffle: { tache: '4B002E49FBF1D50A', secondes: 30 },
  silence: { tache: '254C2E1B19F4B04E', secondes: 90 },
  garde: { tache: '411156B0A96AEA0A', secondes: 300, centre: [-1010, 70, -860], rayon: 48 },
  communaute: { tache: '1B2AE5490560266B', gardes: 3 },
  decoctionTicks: 900, // 45 s (l'effet de l'objet dure autant, atheria_objets.js) : 30 s demandées + le temps d'entrer
  J: null
}

function preuvesJ() {
  if (!PREUVES.J) PREUVES.J = {
    SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return PREUVES.J
}

// la tâche est-elle ouverte pour ce joueur ? (quête débloquée, pas encore faite)
function preuvesTache(p, id) {
  try {
    var J = preuvesJ(), t = J.SQF.INSTANCE.getTask(J.QOB.parseCodeString(id))
    if (!t) return null
    var td = J.TD.get(p)
    if (!td || td.isCompleted(t) || !td.canStartTasks(t.getQuest())) return null
    return { t: t, td: td }
  } catch (e) { return null }
}

function preuvesValider(p, id, icone, texte) {
  var k = preuvesTache(p, id)
  if (!k) return false
  k.td.setProgress(k.t, k.t.getMaxProgress())
  atheriaHudAction(p, icone, texte, 'vert')
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:ui.toast.challenge_complete player @s ~ ~ ~ 0.7 1.2')
  console.info('[PREUVES] ' + p.username + ' : tâche ' + id + ' validée')
  return true
}

function preuvesTemps(p) { return Number(p.server.overworld().getLevelData().getGameTime()) }

// décoction active ? (lue aussi par atheria_air.js)
function atheriaDecoctionActive(p) {
  return p.persistentData.getLong('atheria_decoction_fin') > preuvesTemps(p)
}

ItemEvents.foodEaten('atheria:decoction_fundi', event => {
  var p = event.player
  if (!p) return
  p.persistentData.putLong('atheria_decoction_fin', preuvesTemps(p) + PREUVES.decoctionTicks)
  p.persistentData.putInt('atheria_souffle_s', 0)
  var ouverte = preuvesTache(p, PREUVES.souffle.tache) != null
  atheriaHudAction(p, 'atheria:decoction_fundi', ouverte ? 'Le Foundi t\'a prévenu : 30 secondes dans l\'air contaminé, sans masque.' : 'Goût de terre mouillée. L\'air toxique te laisse tranquille 45 secondes.', 'ambre')
})

// appelé par atheria_air.js toutes les 2 s quand le joueur respire l'air contaminé sous décoction
function atheriaEpreuveSouffle(p, pas, masque) {
  var d = p.persistentData
  if (masque) {
    if (preuvesTache(p, PREUVES.souffle.tache)) atheriaHudAction(p, 'atheria:decoction_fundi', 'L\'épreuve se fait sans masque : retire-le.', 'ambre')
    d.putInt('atheria_souffle_s', 0)
    return
  }
  if (!preuvesTache(p, PREUVES.souffle.tache)) return
  var s = d.getInt('atheria_souffle_s') + pas
  d.putInt('atheria_souffle_s', s)
  if (s >= PREUVES.souffle.secondes) {
    d.putInt('atheria_souffle_s', 0)
    // q_ch4_souffle : lu par le dialogue de Hajar (hajar.json), partagé à l'alliance comme tous les tags q_ch
    if (preuvesValider(p, PREUVES.souffle.tache, 'atheria:decoction_fundi', 'Épreuve du souffle réussie : tu as respiré le Nid. Hajar t\'attend.')) p.addTag('q_ch4_souffle')
  } else atheriaHudAction(p, 'atheria:decoction_fundi', 'Épreuve du souffle : ' + s + ' / ' + PREUVES.souffle.secondes + ' s', '', s / PREUVES.souffle.secondes)
}

// --- le silence utile : on note l'entrée dans l'air contaminé, un infecté tué casse la série
EntityEvents.death(event => {
  var src = event.source, p = src ? src.player : null
  if (!p || !p.isPlayer()) return
  if (String(event.entity.type).indexOf('spore:') != 0) return
  if (p.persistentData.getLong('atheria_silence_debut') > 0) p.persistentData.putBoolean('atheria_silence_tue', true)
})

function preuvesSilence(p) {
  var d = p.persistentData, dans = d.getBoolean('atheria_air_dans'), debut = d.getLong('atheria_silence_debut')
  if (dans && debut <= 0) {
    if (!preuvesTache(p, PREUVES.silence.tache)) return
    d.putLong('atheria_silence_debut', preuvesTemps(p))
    d.putBoolean('atheria_silence_tue', false)
    atheriaHudAction(p, 'atheria:cendre_grise', 'Le silence utile : 90 secondes ici, sans tuer un seul infecté.', 'ambre')
    return
  }
  if (debut <= 0) return
  var s = Math.floor((preuvesTemps(p) - debut) / 20)
  if (dans) {
    if (d.getBoolean('atheria_silence_tue')) return
    if (s < PREUVES.silence.secondes && s % 10 < 2) atheriaHudAction(p, 'atheria:cendre_grise', 'Silence : ' + s + ' / ' + PREUVES.silence.secondes + ' s', '', s / PREUVES.silence.secondes)
    else if (s >= PREUVES.silence.secondes && s < PREUVES.silence.secondes + 2) atheriaHudAction(p, 'atheria:cendre_grise', 'C\'est bon : ressors sans te battre.', 'vert')
    return
  }
  // sortie de l'air contaminé : on juge
  var tue = d.getBoolean('atheria_silence_tue')
  d.remove('atheria_silence_debut'); d.remove('atheria_silence_tue')
  if (!tue && s >= PREUVES.silence.secondes) preuvesValider(p, PREUVES.silence.tache, 'atheria:cendre_grise', 'Le silence utile : contrat rempli.')
  else if (preuvesTache(p, PREUVES.silence.tache)) atheriaHudAction(p, 'atheria:cendre_grise', tue ? 'Tu as tué un infecté : le silence est rompu. Recommence.' : 'Trop court : ' + s + ' / ' + PREUVES.silence.secondes + ' s.', 'rouge')
}

// --- garde de nuit : lune de sang (Enhanced Celestials) ou événement « lune de sang » de l'acte (atheria_campagne.js)
function preuvesLuneSang(server) {
  try {
    if (typeof atheriaEvt === 'function' && atheriaEvt(server, 'lune_de_sang').getBoolean('actif')) return true
  } catch (e) { }
  try {
    if (!PREUVES.EC2) PREUVES.EC2 = Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials')
    var f = PREUVES.EC2.lunarForecastWorldData(server.overworld()).orElse(null)
    if (!f || !f.isEventActive()) return false
    var id = '' + f.currentLunarEventHolder()
    return id.indexOf('blood_moon') >= 0
  } catch (e) { return false }
}

function preuvesGarde(p, sang) {
  var g = PREUVES.garde, d = p.persistentData
  if (!sang) { if (d.contains('atheria_garde_s')) d.remove('atheria_garde_s'); return }
  if (String(p.level.dimension) != 'minecraft:overworld') return
  var dx = p.x - g.centre[0], dz = p.z - g.centre[2]
  if (dx * dx + dz * dz > g.rayon * g.rayon) return
  if (!preuvesTache(p, g.tache)) return
  var s = d.getInt('atheria_garde_s') + 2
  d.putInt('atheria_garde_s', s)
  if (s >= g.secondes) { d.remove('atheria_garde_s'); preuvesValider(p, g.tache, 'minecraft:red_candle', 'Garde de nuit tenue au Refuge.') }
  else if (s % 30 < 2) atheriaHudAction(p, 'minecraft:red_candle', 'Garde de nuit : ' + Math.floor(s / 60) + ' / 5 min', '', s / g.secondes)
}

// --- une communauté : un garde naît d'un villageois, près d'un joueur qui tient une épée
EntityEvents.spawned('guardvillagers:guard', event => {
  var e = event.entity, server = e.server
  if (!server) return
  server.players.forEach(p => {
    if (p.level != e.level || p.distanceToEntity(e) > 6) return
    if (String(p.mainHandItem.id).indexOf('sword') < 0) return
    if (!preuvesTache(p, PREUVES.communaute.tache)) return
    var n = p.persistentData.getInt('atheria_gardes_recrues') + 1
    p.persistentData.putInt('atheria_gardes_recrues', n)
    if (n >= PREUVES.communaute.gardes) preuvesValider(p, PREUVES.communaute.tache, 'minecraft:iron_sword', 'Une communauté : 3 gardes veillent sur le village.')
    else atheriaHudAction(p, 'minecraft:iron_sword', 'Garde recruté : ' + n + ' / ' + PREUVES.communaute.gardes, 'vert', n / PREUVES.communaute.gardes)
  })
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 17 || server.players.isEmpty()) return
  var sang = preuvesLuneSang(server)
  server.players.forEach(p => {
    if (p.isSpectator() || !p.isAlive()) return
    preuvesSilence(p)
    preuvesGarde(p, sang)
  })
})
