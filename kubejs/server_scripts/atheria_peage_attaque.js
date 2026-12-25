// Atheria - « Attaquer le barrage » jouable (revue du chapitre 2, 12/12).
// Constat en jouant le chapitre 2 dans le vrai jeu : Vinicius, posé sur la carte gelée, n'est pas attaquable par les
// joueurs (réglage par défaut d'Easy NPC). La voie « Attaquer le barrage » du péage ne pouvait donc jamais être validée,
// et sa deuxième tâche (« Le barrage est tombé ») attendait un clic dans le carnet que rien n'annonçait.
// Ici, version sobre, sans cinématique :
//  - Vinicius devient attaquable seulement quand un joueur dont le choix du péage est encore ouvert (il a parlé à Bacar,
//    il n'a ni payé ni contourné) est à moins de 40 blocs ; le reste du temps il reste intouchable, comme avant ;
//  - au premier coup, le barrage se défend : une bande de Coupeurs sort (même bande que les embuscades de route,
//    atheria_coupeurs.js, qui la fait repartir toute seule) ;
//  - quand Vinicius tombe, les deux tâches sont validées pour tous les joueurs présents dont le choix est ouvert
//    (l'alliance suit par atheria_quetes_equipe.js). Son retour un jour de jeu plus tard reste géré par atheria_campagne.js.
// La grande embuscade scénarisée (atheria_peage_scene.js, fil des quêtes) prend la main quand elle est installée : ce
// fichier ne touche alors plus à Vinicius et se contente de valider les tâches à sa mort.
var PATT = {
  tag: 'dialogue.vinicius',
  centre: [1626.5, 69, -40.5],
  rayon: 40,
  periode: 40,
  vie: 40,
  taches: ['5011F469A179F8B3', '1D0AC4F1F0F6D8CD'],
  attaquable: null,   // dernier état posé sur Vinicius
  bande: 0            // heure (ms) de la dernière sortie de bande
}

function pattScene() { return typeof PEAGE !== 'undefined' }

function pattOuvert(p) {
  return p.tags.contains('q_ch2_peage') && !p.tags.contains('peage_franchi')
}

function pattVinicius(level) {
  var c = PATT.centre, r = PATT.rayon, v = null
  level.getEntitiesWithin(AABB.of(c[0] - r, c[1] - 12, c[2] - r, c[0] + r, c[1] + 12, c[2] + r)).forEach(e => {
    if (!v && e.isAlive() && e.tags.contains(PATT.tag)) v = e
  })
  return v
}

function pattJoueurs(server) {
  var c = PATT.centre, l = []
  server.players.forEach(p => {
    if (String(p.level.dimension) != 'minecraft:overworld' || p.isSpectator() || !pattOuvert(p)) return
    var dx = p.x - c[0], dz = p.z - c[2]
    if (dx * dx + dz * dz <= PATT.rayon * PATT.rayon) l.push(p)
  })
  return l
}

function pattPoser(server, v, oui) {
  server.runCommandSilent('data merge entity ' + v.uuid + ' {EntityAttribute:{IsAttackableByPlayers:' + (oui ? '1b' : '0b') +
    ',IsAttackableByMonsters:0b,IsAttackableByFactions:0b,IsInvulnerable:0b,IsKnockbackResistant:1b,IsExplosionResistant:1b}}')
  if (oui) {
    server.runCommandSilent('attribute ' + v.uuid + ' minecraft:generic.max_health base set ' + PATT.vie)
    server.runCommandSilent('data merge entity ' + v.uuid + ' {Health:' + PATT.vie + '.0f}')
  }
  PATT.attaquable = oui
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % PATT.periode != 23 || pattScene()) return
  try {
    var joueurs = pattJoueurs(server)
    if (!joueurs.length && PATT.attaquable !== true) return
    var v = pattVinicius(server.overworld())
    if (!v) { PATT.attaquable = null; return }
    var oui = joueurs.length > 0
    if (PATT.attaquable !== oui) pattPoser(server, v, oui)
  } catch (x) { console.warn('[Atheria péage attaque] ' + x) }
})

// premier coup porté à Vinicius : le barrage se défend
EntityEvents.afterHurt(event => {
  var v = event.entity
  if (!v || !v.tags || !v.tags.contains(PATT.tag) || pattScene()) return
  try {
    var p = event.source.player
    if (!p || !pattOuvert(p)) return
    var maintenant = Date.now()
    if (maintenant - PATT.bande < 4 * 60 * 1000) return
    PATT.bande = maintenant
    var groupe = pattJoueurs(event.server)
    if (groupe.indexOf(p) < 0) groupe.push(p)
    var stade = Math.max(2, atheriaCoupeursStade(p)), n = 3 + Math.min(3, groupe.length - 1), faits = 0
    for (var essai = 0; essai < 40 && faits < n; essai++) {
      var a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 8
      var x = Math.floor(p.x - Math.sin(a) * d), z = Math.floor(p.z + Math.cos(a) * d)
      var y = atheriaCoupeursSol(p.level, x, z)
      if (y == null || Math.abs(y - p.y) > 3) continue
      event.server.runCommandSilent('execute in minecraft:overworld positioned ' + (x + 0.5) + ' ' + y + ' ' + (z + 0.5) +
        ' summon easy_npc:humanoid run data merge entity @s ' + atheriaCoupeursSnbt(stade, faits, p.username))
      faits++
    }
    groupe.forEach(q => {
      if (faits) q.persistentData.putLong('atheria_coupeurs_fin', maintenant + COUPEURS.vieMin * 60 * 1000)
      atheriaHudBanniere(q, 'danger', 'Péage de la RN1', 'Le barrage se défend', 'Abats Vinicius, ou décroche tant qu\'il est temps.')
      q.server.runCommandSilent('execute as ' + q.username + ' at @s run playsound minecraft:entity.pillager.celebrate hostile @s ~ ~ ~ 1 0.8')
    })
  } catch (x) { console.warn('[Atheria péage attaque] ' + x) }
})

// Vinicius tombe : les deux tâches de « Attaquer le barrage » pour ceux dont le choix est ouvert
EntityEvents.death(event => {
  var v = event.entity
  if (!v || !v.tags || !v.tags.contains(PATT.tag)) return
  try {
    PATT.attaquable = null
    var presents = pattJoueurs(event.server)
    var tueur = event.source ? event.source.player : null
    if (tueur && pattOuvert(tueur) && presents.indexOf(tueur) < 0) presents.push(tueur)
    presents.forEach(p => {
      PATT.taches.forEach(t => event.server.runCommandSilent('ftbquests change_progress ' + p.username + ' complete ' + t))
      // leur lieutenant à terre, les Coupeurs décrochent : la bande repart tout de suite
      p.level.getEntities().filter(e => e.tags.contains('atheria_coupeur_' + p.username)).forEach(e => e.discard())
      p.persistentData.remove('atheria_coupeurs_fin')
      // réplique du script (« Mort de Vinicius si combat »), sans rien d'autre derrière
      atheriaHudBanniere(p, 'fin', 'Péage de la RN1', 'Le barrage est tombé', 'Vinicius regarde ses mains : « Même ici, ils me l\'enlèvent. » Les Coupeurs décrochent.')
    })
  } catch (x) { console.warn('[Atheria péage attaque] ' + x) }
})
