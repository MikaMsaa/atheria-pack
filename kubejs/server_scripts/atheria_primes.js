// Atheria - prime PvP (Mika 22/11, mécanique validée).
// Un survivant qui tue 3 autres joueurs en moins de 24 h (temps réel) devient « recherché » :
//  - la radio annonce une prime en bons CAF et, toutes les 5 minutes, sa position approximative (à 100 blocs près) ;
//  - chaque nouveau meurtre augmente la prime (10 bons par meurtre, 50 au plus) ;
//  - celui qui l'abat touche la prime ; tuer un recherché ne compte pas comme un meurtre ;
//  - la prime s'éteint au bout de 2 h sans nouveau meurtre.
// La tombe (Corpse) reste réservée à son propriétaire 30 minutes, puis s'ouvre à tous : config/corpse-server.toml.
var PRIME_SEUIL = 3
var PRIME_FENETRE = 24 * 3600 * 1000
var PRIME_DUREE = 2 * 3600 * 1000
var PRIME_PAR_MEURTRE = 10
var PRIME_MAX = 50

function atheriaRadio(server, texte) {
  atheriaHudRadioTous(server, 'primes', texte)
}

function atheriaNom(e) {
  return e.isPlayer() ? e.username : e.name.string
}

function atheriaPrimeLue(joueur) {
  var d = joueur.persistentData
  var prime = d.getInt('atheria_prime')
  if (prime > 0 && Date.now() > d.getLong('atheria_prime_fin')) {
    d.remove('atheria_prime')
    d.remove('atheria_prime_fin')
    joueur.removeTag('atheria_recherche')
    return 0
  }
  return prime
}

// Revue du 15/12 : l'auteur vient de atheria_combat_credit.js (avec First Aid, la mort d'un joueur mis à terre n'a plus
// d'auteur et rien n'était compté). Les deux systèmes se complètent : un combat qui compte pour la cote (adversaire
// classé, pas de répétition, pas à la sortie d'une zone sûre) est un duel, et abattre un traqué qui porte une prime est
// la traque ; ni l'un ni l'autre n'est un meurtre. Tout ce que la cote refuse reste un meurtre : s'en prendre aux
// joueurs du bas du classement, à la même victime trois fois dans la journée, à celui qui sort d'une zone sûre.
// Sans cela, à dix joueurs, tout joueur actif en combat serait « recherché » en permanence.
// PRIME_DUELS_COMPTENT = true rétablit l'ancienne règle (toute mort de joueur compte).
var PRIME_DUELS_COMPTENT = false
EntityEvents.death('minecraft:player', event => {
  var src = event.source, v = event.entity
  var tueur = typeof atheriaCombatTueur == 'function' ? atheriaCombatTueur(v, src, 'meurtre') : (src ? src.player : null)
  if (!tueur || !tueur.isPlayer() || tueur.uuid.equals(v.uuid)) return
  if (typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(tueur, v)) return
  if (atheriaPrimeLue(v) <= 0 && !PRIME_DUELS_COMPTENT && typeof atheriaTraqueMeurtre == 'function' && !atheriaTraqueMeurtre(v, src)) return
  atheriaPrimeMeurtre(tueur, v)
})

function atheriaPrimeMeurtre(tueur, victime) {
  var server = tueur.server
  var maintenant = Date.now()

  // la victime était recherchée : le tueur touche la prime
  var prime = atheriaPrimeLue(victime)
  if (prime > 0) {
    victime.persistentData.remove('atheria_prime')
    victime.persistentData.remove('atheria_prime_fin')
    victime.persistentData.remove('atheria_meurtres')
    victime.removeTag('atheria_recherche')
    // triche du 25/12 : deux amis se tuaient en boucle (A abat B 3 fois, B abat A et touche la prime, et ainsi de suite).
    // La prime d'un même recherché n'est payée qu'une fois par 24 h ; après, l'arrestation efface l'avis sans argent.
    var dejaPayee = victime.persistentData.getLong('atheria_prime_payee')
    if (dejaPayee > 0 && maintenant - dejaPayee < PRIME_FENETRE) {
      atheriaRadio(server, '« ' + atheriaNom(victime) + ' a été arrêté par ' + tueur.username + '. Sa prime a déjà été payée aujourd\'hui. »')
      if (typeof atheriaJournal === 'function') atheriaJournal(server, 'atheria:bon_caf', tueur.username + ' a abattu ' + atheriaNom(victime) + ' : prime déjà payée dans les 24 h, rien versé.', 'rouge')
      return
    }
    victime.persistentData.putLong('atheria_prime_payee', maintenant)
    server.runCommandSilent('give ' + tueur.username + ' atheria:bon_caf ' + prime)
    if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(tueur, 'prime', prime)
    atheriaRadio(server, '« ' + atheriaNom(victime) + ' ne fera plus de victimes. ' + tueur.username + ' touche la prime de ' + prime + ' bons CAF. »')
    if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.primeTouchee(tueur.username, atheriaNom(victime), prime))
    if (typeof atheriaJournal === 'function') atheriaJournal(server, 'atheria:bon_caf', tueur.username + ' a abattu ' + atheriaNom(victime) + ' et touché la prime de ' + prime + ' bons CAF.', 'or')
    return
  }

  // sinon c'est un meurtre : on garde ceux des dernières 24 h, « heure:uuid de la victime »
  // (25/12 : la règle dit « 3 autres joueurs » ; tuer 3 fois le même ami suffisait à créer une prime à encaisser)
  var d = tueur.persistentData
  var liste = String(d.getString('atheria_meurtres') || '').split(',').filter(t => t && maintenant - Number(t.split(':')[0]) < PRIME_FENETRE)
  liste.push(maintenant + ':' + victime.uuid)
  d.putString('atheria_meurtres', liste.join(','))
  var victimes = {}
  liste.forEach(t => { victimes[t.split(':')[1] || t] = true })
  var nbVictimes = Object.keys(victimes).length
  if (nbVictimes < PRIME_SEUIL) return

  var avant = atheriaPrimeLue(tueur)
  // la prime suit le nombre de joueurs DIFFÉRENTS abattus : retuer le même ami ne la fait plus monter (relecture 25/12)
  var nouvelle = Math.min(PRIME_MAX, Math.max(avant, nbVictimes * PRIME_PAR_MEURTRE))
  d.putInt('atheria_prime', nouvelle)
  d.putLong('atheria_prime_fin', maintenant + PRIME_DUREE)
  tueur.addTag('atheria_recherche')
  atheriaRadio(server, '« Avis à tous : ' + tueur.username + ' abat les siens. Prime : ' + nouvelle + ' bons CAF pour qui l\'arrête. »')
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.recherche(tueur.username, nouvelle,
    nbVictimes + ' survivants abattus en moins de 24 heures. La prime tient 2 heures, payée à qui l\'arrête.'))
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:skeleton_skull', tueur.username + ' est recherché : ' + nouvelle + ' bons CAF sur sa tête.', 'rouge')
  atheriaHudBanniere(tueur, 'danger', 'Avis de recherche', 'Ta tête est mise à prix', nouvelle + ' bons CAF. Hodina FM donne ta position toutes les 5 minutes pendant 2 heures.')
}

// position des recherchés toutes les 5 minutes
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 6000 != 3000) return
  server.players.forEach(p => {
    if (atheriaPrimeLue(p) <= 0) return
    var x = Math.round(p.x / 100) * 100
    var z = Math.round(p.z / 100) * 100
    atheriaRadio(server, '« ' + p.username + ' a été vu vers X ' + x + ', Z ' + z + '. Prime : ' + p.persistentData.getInt('atheria_prime') + ' bons CAF. »')
  })
})
