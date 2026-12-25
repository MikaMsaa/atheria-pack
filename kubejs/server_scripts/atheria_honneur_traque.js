// Atheria - cote de combat et traque du top 3 (Mika 15/12 : « un système d'ELO très poussé avec le top 3 qui rapporte
// différents points ; s'ils se déconnectent pour fuir le combat après la révélation, ils perdent des points ; les derniers
// du classement ne rapportent rien ; primes pas capées, connectées à l'économie dynamique »).
// REVUE COMPLÈTE du 15/12 au soir (Mika : « le revérifier, trouver ses défauts, anticiper toutes les situations,
// équilibrer parfaitement, pousser le système loin, personne trop avantagé ni trop désavantagé »).
// Les calculs de cote sont dans atheria_cote_regles.js, le crédit des éliminations dans atheria_combat_credit.js.
//
// 1. TRAQUE DU TOP 3 (cote ≥ 1050, 4 combats au moins, joué dans les 7 derniers jours). Chaque traqué a SON horloge :
//    30 minutes de jeu EXPOSÉ (connecté, vivant, hors zone sûre, hors protection, hors cinématique et soirée, avec au
//    moins un chasseur possible en ligne) et il est repéré : fumée de signal + fusées OR / ARGENT / BRONZE pendant
//    2 minutes, zone sur la carte, cor, bannière, radio, et la piste dans le HUD de tous. L'horloge se met en pause en zone
//    sûre ou hors ligne : se déconnecter ou rentrer au district juste avant ne fait que reporter la révélation.
//    Prévenu 1 minute avant. Jamais repéré dans les 3 minutes qui suivent sa sortie d'une zone sûre (pas de piège à la
//    porte), ni dans les 2 minutes après sa connexion, ni pendant les 30 minutes qui suivent sa mort.
// 2. PRIME SANS PLAFOND, indexée sur l'économie (indice = médiane des gains de bons de la semaine / 150, borné 0,5 à 4).
//    La première révélation de la semaine pose 30 / 20 / 12 bons × indice sur sa tête, chaque révélation suivante ajoute
//    5 × indice. Elle ne grossit donc que si le traqué s'expose vraiment. Ceux qui l'abattent se la partagent selon leurs
//    dégâts ; elle repart alors de zéro. Le lundi, une prime encore debout revient pour MOITIÉ à celui qui la portait.
//    Le traqué y trouve son compte : tenir rapporte (moitié de la prime), et abattre un chasseur qui l'attaquait pendant
//    qu'il est repéré lui rapporte au moins +8 de cote et 25 % de sa propre prime en bons.
// 3. FUITE : se déconnecter hors zone sûre après l'avis ou dans les 5 minutes qui suivent sa révélation, ou dans les 30 s
//    après un coup d'un joueur. Revenu dans les 5 minutes (coupure, plantage) : rien, mais il est repéré dès son retour.
//    Sinon : −30 / −20 / −15 de cote (−15 hors top 3), −10 % de ses points de la semaine, et la moitié de sa prime au
//    dernier chasseur qui l'a touché. Se déconnecter À TERRE après des coups d'un joueur compte comme une élimination.
//    Arrêt ou redémarrage du serveur : jamais compté, et les fuites en attente sont oubliées au démarrage.
//    Rien n'est compté si personne ne peut le chasser (seul en ligne, soirée, répit) ni s'il vient de mourir. Tant que
//    partir serait une fuite, le HUD l'affiche : « Ne te déconnecte pas » avec le temps restant (atheriaTraqueFuiteReste).
// 4. NE COMPTENT PAS : entre alliés ou anciens alliés (7 jours), victime qui sortait d'une zone sûre depuis moins d'une
//    minute, coups portés depuis une zone sûre (annulés), tournoi, victime du bas du classement.
// 5. MEURTRES (atheria_primes.js) : un combat qui a compté pour la cote est un duel, et abattre un traqué qui porte une
//    prime est la traque ; ni l'un ni l'autre n'est un meurtre. Tout ce que la cote refuse en reste un.
// Op : /traque etat | maintenant | cote <joueur> <valeur> <combats> | expo <joueur> <secondes> | raz saison
var TRAQUE = {
  periodeS: 30 * 60, avisS: 60,
  apresConnexionMs: 2 * 60 * 1000, apresZoneMs: 3 * 60 * 1000, retourConnexionMs: 30 * 1000,
  rangs: [
    { nom: 'or', base: 30, fuite: 30, rayon: 75, decalage: 60, couleurs: '14724096,16766720', fondu: '16777164', son: 0.8 },
    { nom: 'argent', base: 20, fuite: 20, rayon: 100, decalage: 80, couleurs: '13421772,16777215', fondu: '11184810', son: 1.0 },
    { nom: 'bronze', base: 12, fuite: 15, rayon: 125, decalage: 100, couleurs: '13467442,10506797', fondu: '16753920', son: 1.2 }
  ],
  parRevelation: 5,
  mort: { repitMs: 30 * 60 * 1000 },
  defense: { apresRevelationMs: 10 * 60 * 1000, part: 0.25 },
  fuite: { apresRevelationMs: 5 * 60 * 1000, apresCoupMs: 30 * 1000, retourMs: 5 * 60 * 1000, horsTop: 15, points: 0.10 },
  exAllieMs: 7 * 86400 * 1000,
  fumee: { dureeS: 120, vie: 40 },
  connexions: {}, fumees: [], revelerVite: {}, abandons: {}, hud: {},
  etat: null, cote: null, sale: 0
}
var ATHERIA_CARTE_TRAQUE = []        // [nom, x, z] montrés sur la carte (atheria_carte.js)

// ---------------------------------------------------------------- états (gardés en mémoire, écrits quand ils changent)
function atheriaJsonLire(server, cle) {
  try { return JSON.parse(String(server.persistentData.getString(cle) || '')) } catch (x) { return null }
}
function atheriaCoteEtat(server) {
  var e = TRAQUE.cote
  if (e) return e
  e = atheriaJsonLire(server, 'atheria_cote') || {}
  if (!e.j) e.j = {}
  // JSON relu par Rhino : des doubles (« 1170.0 ») ; entiers pour les textes
  Object.keys(e.j).forEach(n => { var x = e.j[n]; x.c = x.c | 0; x.n = x.n | 0; x.v = x.v | 0; x.d = x.d | 0; x.max = x.max | 0 })
  TRAQUE.cote = e
  return e
}
function atheriaCoteEcrire(server, e) { TRAQUE.cote = e; server.persistentData.putString('atheria_cote', JSON.stringify(e)) }

function atheriaTraqueEtat(server) {
  var e = TRAQUE.etat
  if (!e) {
    e = atheriaJsonLire(server, 'atheria_traque') || {}
    if (!e.semaine) e.semaine = atheriaEniySemaine()
    TRAQUE.etat = e
  }
  ;['pots', 'posee', 'expo', 'payes', 'defenses', 'repit', 'equipes', 'fuyards', 'avis', 'revelee', 'lieux'].forEach(k => { if (!e[k]) e[k] = {} })
  if (!e.top) e.top = []
  if (e.semaine != atheriaEniySemaine()) {
    // lundi : une prime encore debout revient pour moitié à celui qui l'a portée
    var h = typeof atheriaHonneurEtat == 'function' ? atheriaHonneurEtat(server) : null
    Object.keys(e.pots).forEach(nom => {
      var b = Math.floor((e.pots[nom] || 0) / 2)
      if (h && b > 0) atheriaHonneurDonner(h, nom, b, [], 'Tu as tenu jusqu\'au lundi : la moitié de la prime posée sur ta tête est pour toi')
    })
    // versé tout de suite aux joueurs en ligne (les autres le reçoivent à leur prochaine connexion)
    if (h && typeof atheriaHonneurPayer == 'function') server.players.forEach(p => { try { atheriaHonneurPayer(p, h) } catch (x) {} })
    if (h) atheriaHonneurEcrire(server, h)
    e.semaine = atheriaEniySemaine(); e.pots = {}; e.posee = {}
    atheriaTraqueEcrire(server, e)
  }
  Object.keys(e.pots).forEach(n => { e.pots[n] = e.pots[n] | 0 })
  Object.keys(e.expo).forEach(n => { e.expo[n] = e.expo[n] | 0 })
  return e
}
function atheriaTraqueEcrire(server, e) { TRAQUE.etat = e; TRAQUE.sale = 0; server.persistentData.putString('atheria_traque', JSON.stringify(e)) }

function atheriaTraqueJour() { return String(Math.floor((Date.now() + 4 * 3600 * 1000) / 86400000)) }
function atheriaTraquePlace(r) { return ['1er', '2e', '3e'][r] }
function atheriaTraqueEnLigne(server, nom) { return server.getPlayerList().getPlayerByName(nom) }

// ---------------------------------------------------------------- indice économique
var TRAQUE_FU = Java.loadClass('org.apache.commons.io.FileUtils')
function atheriaTraqueIndice(server, e) {
  var jour = atheriaTraqueJour()
  if (e.indice && e.indice.jour == jour) return e.indice.v
  var gains = {}
  try {
    for (var i = 0; i < 7; i++) {
      var f = atheriaEcoFichier(atheriaEcoJour(Date.now() - i * 86400000))
      if (!f.exists()) continue
      String(TRAQUE_FU['readFileToString(java.io.File,java.lang.String)'](f, 'UTF-8')).split('\n').forEach(l => {
        if (!l) return
        // les ventes entre joueurs du tableau sont des transferts, pas des revenus : 3 amis qui se repassent des bons
        // tenaient la médiane et poussaient l'indice à 4 (banc 25/12)
        try { var o = JSON.parse(l); if (o.m > 0 && o.s != 'solde' && !/^echange_/.test(o.s) && !/^prime_traque/.test(o.s)) gains[o.j] = (gains[o.j] || 0) + o.m } catch (x) {}
      })
    }
  } catch (x) { console.warn('[Atheria traque] indice : ' + x) }
  var l = Object.keys(gains).map(k => gains[k]).sort((a, b) => a - b)
  var med = l.length >= 3 ? l[Math.floor(l.length / 2)] : 150     // trop peu de joueurs : indice neutre
  var v = Math.round(Math.max(0.5, Math.min(4, med / 150)) * 100) / 100
  e.indice = { jour: jour, v: v, med: med, n: l.length }
  atheriaTraqueEcrire(server, e)
  return v
}

// ---------------------------------------------------------------- classement
function atheriaCoteClasse(server) { return atheriaCoteClasser(atheriaCoteEtat(server)) }
function atheriaTraqueTop(server) { return atheriaCoteTop(atheriaCoteEtat(server), Date.now()) }

// ---------------------------------------------------------------- alliances
function atheriaTraqueAlliances(server) {
  var e = atheriaTraqueEtat(server), now = Date.now(), change = false
  server.players.forEach(p => {
    var a = typeof atheriaAllianceEquipe == 'function' ? atheriaAllianceEquipe(p) : null
    var id = a ? a.id : '', m = e.equipes[p.username]
    if (!m) { e.equipes[p.username] = { id: id, ancien: '', quitte: 0 }; change = true; return }
    if (m.id != id) { if (m.id) { m.ancien = m.id; m.quitte = now } m.id = id; change = true }
  })
  if (change) atheriaTraqueEcrire(server, e)
}
// l'alliance d'un joueur, même hors ligne ('' = seul)
function atheriaTraqueCamp(server, nom) {
  var m = atheriaTraqueEtat(server).equipes[nom]
  return m ? m.id : ''
}
function atheriaTraqueExAllie(e, a, b) {
  var ma = e.equipes[a], mb = e.equipes[b], now = Date.now()
  if (!ma || !mb) return false
  var ra = ma.ancien && now - ma.quitte < TRAQUE.exAllieMs, rb = mb.ancien && now - mb.quitte < TRAQUE.exAllieMs
  if (ra && ma.ancien == mb.id) return true
  if (rb && mb.ancien == ma.id) return true
  return ra && rb && ma.ancien == mb.ancien        // tous deux viennent de quitter la même alliance
}

// ---------------------------------------------------------------- l'horloge du traqué
// un autre joueur pourrait-il le chasser en ce moment ? (ni allié, ni protégé, ni spectateur)
function atheriaTraqueChasseur(server, p) {
  var ok = false
  server.players.forEach(q => {
    if (ok || q.username == p.username || q.isSpectator() || q.isCreative()) return
    if (typeof atheriaPvpProtectionMin == 'function' && atheriaPvpProtectionMin(q) > 0) return
    if (typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(p, q)) return
    ok = true
  })
  return ok
}

// pourquoi son horloge est en pause ('' : elle tourne)
function atheriaTraqueRefus(server, p, e) {
  if (!p || !p.isAlive()) return 'mort'
  if (p.isSpectator() || p.isCreative()) return 'mode'
  if (String(p.level.dimension) != 'minecraft:overworld') return 'dimension'
  if ((e.repit[p.username] || 0) > Date.now()) return 'répit'
  if (atheriaZoneInvulnerable(p.level, p.x, p.z)) return 'zone sûre'
  if (typeof atheriaPvpProtectionMin == 'function' && atheriaPvpProtectionMin(p) > 0) return 'protégé'
  if (typeof atheriaCineProtege == 'function' && atheriaCineProtege(p)) return 'cinématique'
  if (typeof atheriaATerre == 'function' && atheriaATerre(p)) return 'à terre'
  var lv = typeof atheriaLiveEtat == 'function' ? atheriaLiveEtat(server) : null
  if (lv && lv.phase == 'encours') return 'soirée'
  if (!atheriaTraqueChasseur(server, p)) return 'seul'
  return ''
}
function atheriaTraquePauseTexte(refus, e, nom) {
  if (refus == 'zone sûre') return 'À l\'abri en zone sûre'
  if (refus == 'répit') return 'Répit : encore ' + Math.max(1, Math.ceil(((e.repit[nom] || 0) - Date.now()) / 60000)) + ' min'
  if (refus == 'seul') return 'Aucun chasseur en ligne'
  if (refus == 'soirée') return 'En pause pendant la soirée'
  return 'En pause'
}

function atheriaTraqueReveler(server, p, rang, e) {
  var R = TRAQUE.rangs[rang], a = Math.random() * 2 * Math.PI, d = Math.random() * R.decalage, nom = p.username, now = Date.now()
  var cx = Math.round(p.x + Math.cos(a) * d), cz = Math.round(p.z + Math.sin(a) * d)
  var I = atheriaTraqueIndice(server, e)
  var ajout = Math.max(1, Math.round(((e.posee[nom] ? 0 : R.base) + TRAQUE.parRevelation) * I)) | 0
  // la prime ne grossit pas pour un joueur absent du clavier : même place (4 blocs) et même regard qu'à la révélation
  // d'avant (AFK : jusqu'à 800 bons la semaine sans jouer, moitié versée le lundi). Il reste révélé comme les autres.
  var avant = e.lieux[nom], regard = Math.round(p.yRot * 10) / 10
  if (e.posee[nom] && avant && (p.x - avant[0]) * (p.x - avant[0]) + (p.z - avant[1]) * (p.z - avant[1]) < 4 * 4 && Math.abs(regard - avant[2]) < 1) ajout = 0
  e.lieux[nom] = [Math.round(p.x), Math.round(p.z), regard]
  e.posee[nom] = 1
  e.pots[nom] = ((e.pots[nom] || 0) + ajout) | 0
  e.revelee[nom] = now
  e.expo[nom] = 0
  delete e.avis[nom]
  delete TRAQUE.revelerVite[nom]
  var c = atheriaCoteEtat(server)
  atheriaCoteDe(c, nom).expo = now
  atheriaCoteEcrire(server, c)
  var prime = e.pots[nom]
  ATHERIA_CARTE_TRAQUE = ATHERIA_CARTE_TRAQUE.filter(x => x[0] != nom).concat([[nom, cx, cz]])
  TRAQUE.fumees = TRAQUE.fumees.filter(f => f[5] != nom).concat([[cx, Math.round(p.y), cz, now + TRAQUE.fumee.dureeS * 1000, 0, nom, rang, R.rayon]])
  server.runCommandSilent('execute as @a at @s run playsound minecraft:item.goat_horn.sound.2 master @s ~ ~ ~ 0.8 ' + R.son)
  var place = atheriaTraquePlace(rang), couleur = rang == 0 ? 'dorées' : rang == 1 ? 'argentées' : 'bronze'
  server.players.forEach(q => {
    if (q.username == nom) atheriaHudBanniere(q, 'danger', 'Traque · ' + place + ' de la cote', 'Tu es repéré', 'Fumée et fusées sur ta zone pendant 2 minutes. ' + (ajout == 0 ? 'Pas bougé depuis la dernière fois : ta prime n\'a pas grossi. ' : '') + prime + ' bons sur ta tête. Tiens jusqu\'à lundi et la moitié est pour toi.')
    else if (typeof atheriaPvpProtectionMin == 'function' && atheriaPvpProtectionMin(q) > 0) return       // les nouveaux arrivants ne chassent pas
    else if (typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(p, q)) atheriaHudBanniere(q, 'danger', 'Traque · ' + place + ' de la cote', nom + ' est repéré', 'Ton allié a ' + prime + ' bons sur la tête. Les chasseurs suivent la fumée : va le couvrir.')
    else atheriaHudBanniere(q, 'danger', 'Traque · ' + place + ' de la cote', nom + ' est repéré', 'Suis la flèche de l\'avis à droite, ou les fusées ' + couleur + '. ' + prime + ' bons pour qui l\'abat.')
  })
  atheriaHudRadioTous(server, 'primes', '« ' + nom + ' (' + place + ' de la cote) repéré vers X ' + Math.round(cx / 50) * 50 + ', Z ' + Math.round(cz / 50) * 50 + '. ' + prime + ' bons pour qui l\'abat. »')
  if (typeof atheriaJournal == 'function') atheriaJournal(server, 'minecraft:spyglass', nom + ', ' + place + ' de la cote de combat, a été repéré.', 'rouge', nom)
  console.info('[Atheria traque] ' + nom + ' (' + place + ') révélé, zone ' + cx + ' ' + cz + ', prime ' + prime + ' (+' + ajout + ')')
}

function atheriaTraqueFumee(server) {
  var now = Date.now()
  TRAQUE.fumees = TRAQUE.fumees.filter(f => f[3] > now)
  ATHERIA_CARTE_TRAQUE = ATHERIA_CARTE_TRAQUE.filter(c => TRAQUE.fumees.some(f => f[5] == c[0]))
  TRAQUE.fumees.forEach(f => {
    var R = TRAQUE.rangs[f[6]]
    server.runCommandSilent('execute in minecraft:overworld run particle minecraft:campfire_signal_smoke ' + f[0] + ' ' + (f[1] + 3) + ' ' + f[2] + ' 1.5 1 1.5 0.03 25 force @a')
    f[4] = (f[4] || 0) + 1
    if (f[4] % 5 == 1) server.runCommandSilent('execute in minecraft:overworld run summon minecraft:firework_rocket ' + f[0] + ' ' + (f[1] + 2) + ' ' + f[2] +
      ' {LifeTime:' + TRAQUE.fumee.vie + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:3,explosions:[{shape:"large_ball",colors:[I;' + R.couleurs + '],fade_colors:[I;' + R.fondu + '],has_trail:1b,has_twinkle:' + (f[6] == 0 ? '1b' : '0b') + '}]}}}}')
  })
}

// ce que le HUD de ce joueur montre : son état de traqué, et les pistes en cours des autres
function atheriaTraqueHud(server, p, e, top, refus) {
  var nom = p.username, r = top.indexOf(nom), now = Date.now(), o = { r: r, pistes: [] }
  if (r >= 0) {
    o.pot = e.pots[nom] | 0
    o.reste = Math.max(0, TRAQUE.periodeS - (e.expo[nom] | 0))
    o.pause = refus[nom] ? atheriaTraquePauseTexte(refus[nom], e, nom) : ''
  }
  // tant que se déconnecter compterait comme une fuite, le HUD le dit (mêmes conditions que PlayerEvents.loggedOut)
  o.fuite = atheriaTraqueFuiteReste(server, p, e, r, now)
  TRAQUE.fumees.forEach(f => {
    if (f[5] == nom || f[3] <= now) return
    o.pistes.push([f[5], f[6], f[0], f[2], Math.ceil((f[3] - now) / 1000), e.pots[f[5]] | 0, f[7] | 0])
  })
  return o
}

// secondes pendant lesquelles une déconnexion de p serait une fuite (0 = il peut partir)
function atheriaTraqueFuiteReste(server, p, e, rang, now) {
  var nom = p.username
  if (atheriaZoneInvulnerable(p.level, p.x, p.z) || p.isCreative() || p.isSpectator() || !p.isAlive()) return 0
  var s = 0
  // la traque : de l'avis « repéré dans 1 minute » jusqu'à 5 minutes après la révélation, tant qu'un chasseur est là
  var refus = rang >= 0 ? atheriaTraqueRefus(server, p, e) : 'hors top'
  if (refus == '' || refus == 'à terre') {
    if (e.avis[nom]) s = Math.max(0, TRAQUE.periodeS - (e.expo[nom] | 0)) + TRAQUE.fuite.apresRevelationMs / 1000
    if (e.revelee[nom]) s = Math.max(s, (TRAQUE.fuite.apresRevelationMs - (now - e.revelee[nom])) / 1000)
  }
  if (rang >= 0 || !atheriaCoteSansValeur(atheriaCoteEtat(server), nom, now))
    s = Math.max(s, (TRAQUE.fuite.apresCoupMs - (now - atheriaCombatDernierCoup(nom)[0])) / 1000)
  return Math.max(0, Math.ceil(s)) | 0
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 == 7) atheriaTraqueFumee(server)
  if (server.tickCount % 20 != 3) return
  var e = atheriaTraqueEtat(server), now = Date.now(), ecrire = false
  atheriaTraqueFuites(server, e)
  var top = atheriaTraqueTop(server), refus = {}
  // entrées et sorties du top 3 : chacun est prévenu
  if (top.join(',') != e.top.join(',')) {
    top.forEach((nom, r) => {
      if (e.top.indexOf(nom) >= 0) return
      var p = atheriaTraqueEnLigne(server, nom)
      if (p) atheriaHudBanniere(p, 'danger', 'Cote de combat', 'Tu entres dans le top 3', 'Tu es traqué : toutes les 30 minutes passées hors zone sûre, ta position est révélée à tous et ta prime grossit. Tiens jusqu\'à lundi : la moitié est pour toi.')
      atheriaHudRadioTous(server, 'primes', '« ' + nom + ' entre dans le top 3 de la cote de combat. La traque est ouverte. »')
    })
    e.top.forEach(nom => {
      if (top.indexOf(nom) >= 0) return
      delete e.avis[nom]
      var p = atheriaTraqueEnLigne(server, nom)
      if (p) atheriaHudAction(p, 'minecraft:spyglass', 'Tu n\'es plus dans le top 3 : la traque te lâche.', 'vert')
    })
    e.top = top.slice()
    ecrire = true
  }
  top.forEach((nom, r) => {
    var p = atheriaTraqueEnLigne(server, nom)
    if (!p) return
    var raison = atheriaTraqueRefus(server, p, e)
    refus[nom] = raison
    if (raison) return
    e.expo[nom] = (e.expo[nom] | 0) + 1
    TRAQUE.sale++
    if (TRAQUE.revelerVite[nom] && e.expo[nom] < TRAQUE.periodeS) e.expo[nom] = TRAQUE.periodeS
    if (e.expo[nom] >= TRAQUE.periodeS - TRAQUE.avisS && !e.avis[nom]) {
      e.avis[nom] = now; ecrire = true
      if (!TRAQUE.revelerVite[nom]) atheriaHudAction(p, 'minecraft:clock', atheriaTraquePlace(r) + ' de la cote : tu seras repéré dans 1 minute.', 'rouge')
    }
    if (e.expo[nom] < TRAQUE.periodeS) return
    var depuis = now - (TRAQUE.connexions[nom] || 0)
    if (depuis < (TRAQUE.revelerVite[nom] ? TRAQUE.retourConnexionMs : TRAQUE.apresConnexionMs)) return
    if (now - (COMBAT.sortie[nom] || 0) < TRAQUE.apresZoneMs) return
    atheriaTraqueReveler(server, p, r, e)
    ecrire = true
  })
  if (ecrire || TRAQUE.sale >= 30) atheriaTraqueEcrire(server, e)
  // le HUD de chacun (rien n'est envoyé à qui n'a rien à voir)
  server.players.forEach(p => {
    var o = atheriaTraqueHud(server, p, e, top, refus), actif = o.r >= 0 || o.pistes.length > 0 || o.fuite > 0
    if (!actif && !TRAQUE.hud[p.username]) return
    TRAQUE.hud[p.username] = actif
    atheriaHud(p, { t: 'traque', json: JSON.stringify(o) })
  })
})

// ---------------------------------------------------------------- connexions
PlayerEvents.loggedIn(event => {
  var p = event.player, server = p.server, nom = p.username
  TRAQUE.connexions[nom] = Date.now()
  delete TRAQUE.hud[nom]
  var c = atheriaCoteEtat(server)
  atheriaCoteDe(c, nom).vu = Date.now()
  atheriaCoteEcrire(server, c)
  var e = atheriaTraqueEtat(server)
  if (e.fuyards[nom]) {
    // revenu à temps : pas de pénalité, mais repéré dès son retour s'il est traqué
    delete e.fuyards[nom]
    atheriaTraqueEcrire(server, e)
    if (atheriaTraqueTop(server).indexOf(nom) >= 0) {
      TRAQUE.revelerVite[nom] = true
      server.scheduleInTicks(200, () => atheriaHudAction(p, 'minecraft:spyglass', 'Tu as quitté un combat : tu es repéré dès ton retour.', 'rouge'))
    }
  }
})

ServerEvents.loaded(event => {
  // un arrêt du serveur n'est jamais une fuite : celles qui attendaient sont oubliées
  var e = atheriaTraqueEtat(event.server)
  if (Object.keys(e.fuyards).length || Object.keys(e.avis).length) { e.fuyards = {}; e.avis = {}; atheriaTraqueEcrire(event.server, e) }
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 1200 == 600) atheriaTraqueAlliances(server)
  // une fois par jour : retour des absents vers 1000, usure des cotes hautes qui ne s'exposent plus
  if (server.tickCount % 6000 == 3000) {
    var c = atheriaCoteEtat(server), j = atheriaTraqueJour()
    if (c.declin != j) {
      c.declin = j
      atheriaCoteJour(c, Date.now())
      atheriaCoteEcrire(server, c)
    }
  }
})

// ---------------------------------------------------------------- éliminations
function atheriaTraquePayer(server, nom, bons, source, texteHorsLigne) {
  if (bons <= 0) return
  var q = atheriaTraqueEnLigne(server, nom)
  if (q && typeof atheriaEcoDonner == 'function') { atheriaEcoDonner(q, bons, source); return }
  var h = typeof atheriaHonneurEtat == 'function' ? atheriaHonneurEtat(server) : null
  if (h) { atheriaHonneurDonner(h, nom, bons, [], texteHorsLigne); atheriaHonneurEcrire(server, h) }
}

// credit = résultat de atheriaCombatCredit ; abandon = la victime s'est déconnectée à terre
function atheriaTraqueElimination(server, victime, credit, abandon) {
  if (!credit || !credit.parts.length || !atheriaCombatUneFois(credit, 'traque')) return
  var now = Date.now(), parts = credit.parts, chef = parts[0][0]
  if (chef == victime) return
  atheriaTraqueAlliances(server)
  var e = atheriaTraqueEtat(server), c = atheriaCoteEtat(server)
  var pk = atheriaTraqueEnLigne(server, chef)
  var dire = t => { if (pk) atheriaHudAction(pk, 'minecraft:skeleton_skull', t, 'ambre') }
  var campV = atheriaTraqueCamp(server, victime)
  if (campV && atheriaTraqueCamp(server, chef) == campV) return
  if (atheriaTraqueExAllie(e, chef, victime)) return dire('Vous étiez alliés il y a moins de 7 jours : rien ne compte.')
  if (credit.porte) return dire(victime + ' sortait à peine d\'une zone sûre : rien ne compte.')
  parts = parts.filter(t => !atheriaTraqueExAllie(e, t[0], victime))
  var top = atheriaCoteTop(c, now), rangV = top.indexOf(victime), enRepit = (e.repit[victime] || 0) > now
  var rangK = top.indexOf(chef)
  var avantK = atheriaCoteDe(c, chef).c
  // seul contre plusieurs : au moins deux joueurs d'un autre camp l'ont blessé dans la dernière minute
  var campK = atheriaTraqueCamp(server, chef)
  var agresseurs = atheriaCombatAgresseurs(chef, 60000).filter(n => !(campK && atheriaTraqueCamp(server, n) == campK))
  var seul = parts.length == 1 && agresseurs.length >= 2
  // défense : un traqué repéré depuis moins de 10 minutes abat un joueur qui l'attaquait
  var defense = parts.length == 1 && rangK >= 0 && now - (e.revelee[chef] || 0) < TRAQUE.defense.apresRevelationMs && agresseurs.indexOf(victime) >= 0
  var jour = atheriaTraqueJour()
  var r = atheriaCoteElimination(c, now, parts, victime, { jour: jour, semaine: String(e.semaine), rang: enRepit ? -1 : rangV, seul: seul, defense: defense })
  atheriaCoteEcrire(server, c)
  if (!r.valide) {
    if (r.raison == 'bas') dire(victime + ' est en bas du classement : ça ne rapporte rien, et il ne perd rien.')
    else dire('Tu as déjà abattu ' + victime + ' 2 fois aujourd\'hui : plus rien ne compte.')
    if (rangV >= 0 && (e.pots[victime] | 0) > 0) credit.cible = true
    if (rangV >= 0) { e.repit[victime] = now + TRAQUE.mort.repitMs; atheriaTraqueEcrire(server, e) }
    return
  }
  // un combat qui compte pour la cote est un duel, pas un meurtre (atheria_primes.js lit ces deux marques)
  credit.duel = true
  // la prime du traqué : partagée selon les dégâts, une fois par jour par chasseur
  var pot = rangV >= 0 ? (e.pots[victime] | 0) : 0, payes = {}, totalPaye = 0
  if (pot > 0) credit.cible = true
  if (e.payes.jour != jour) e.payes = { jour: jour }
  if (e.defenses.jour != jour) e.defenses = { jour: jour }
  if (pot > 0) {
    parts.forEach(t => {
      var paire = t[0] + '|' + victime
      if (e.payes[paire] || !(r.gains[t[0]] > 0 || parts.length == 1)) return
      var b = Math.round(pot * t[1]) | 0
      if (b <= 0) return
      e.payes[paire] = 1
      payes[t[0]] = b; totalPaye += b
      atheriaTraquePayer(server, t[0], b, 'prime_traque', victime + ' est tombé : ta part de sa prime de traque')
    })
  }
  if (rangV >= 0) {
    e.pots[victime] = 0
    e.expo[victime] = 0
    delete e.avis[victime]
    e.repit[victime] = now + TRAQUE.mort.repitMs
    ATHERIA_CARTE_TRAQUE = ATHERIA_CARTE_TRAQUE.filter(x => x[0] != victime)
    TRAQUE.fumees = TRAQUE.fumees.filter(f => f[5] != victime)
  }
  var bonsDefense = 0
  // une fois par jour par traqué (et non par chasseur abattu) : des amis qui venaient se faire tuer l'un après l'autre
  // lui versaient chacun 25 % de son pot, sans que le pot baisse
  if (defense && (e.pots[chef] | 0) > 0 && !e.defenses[chef + '|' + victime] && !e.defenses[chef]) {
    bonsDefense = Math.round(e.pots[chef] * TRAQUE.defense.part) | 0
    e.defenses[chef + '|' + victime] = 1; e.defenses[chef] = 1
    atheriaTraquePayer(server, chef, bonsDefense, 'prime_traque_defense', 'Tu as abattu ton chasseur')
  }
  atheriaTraqueEcrire(server, e)
  // ce que chacun voit : le chiffre d'abord, la raison en une ligne
  parts.forEach(t => {
    var q = atheriaTraqueEnLigne(server, t[0])
    if (!q) return
    var x = c.j[t[0]], g = r.gains[t[0]] | 0, lignes = []
    if (parts.length > 1) lignes.push('Partagé à ' + parts.length + ' : ' + Math.round(t[1] * 100) + ' % des dégâts.')
    if (r.bonus[t[0]] > 0) lignes.push('Dont +' + r.bonus[t[0]] + ' pour le ' + atheriaTraquePlace(rangV) + ' de la cote.')
    if (seul) lignes.push('Seul contre plusieurs : gain ×1,5.')
    if (t[0] == chef && defense) lignes.push('Tu as abattu ton chasseur' + (bonsDefense > 0 ? ' : ' + bonsDefense + ' bons CAF.' : '.'))
    if (payes[t[0]]) lignes.push('Prime prise : ' + payes[t[0]] + ' bons CAF.')
    if (!lignes.length) lignes.push(victime + (abandon ? ' s\'est déconnecté à terre.' : ' abattu.'))
    atheriaHudBanniere(q, 'quete', 'Cote de combat · ' + atheriaCotePalier(x.c)[1], '+' + g + ' (' + x.c + ')', lignes.join(' '))
  })
  var apresK = c.j[chef].c
  if (pk && atheriaCotePalier(apresK)[0] > atheriaCotePalier(avantK)[0]) server.scheduleInTicks(120, () => atheriaHudBanniere(pk, 'quete', 'Cote de combat', 'Nouveau palier : ' + atheriaCotePalier(apresK)[1], 'Ta cote passe à ' + apresK + '. Le tableau d\'honneur montre le classement complet.'))
  var cv = c.j[victime]
  server.scheduleInTicks(100, () => {
    var q = atheriaTraqueEnLigne(server, victime)
    if (!q) return
    atheriaHudBanniere(q, 'danger', 'Cote de combat · ' + atheriaCotePalier(cv.c)[1], '−' + r.perte + ' (' + cv.c + ')',
      rangV >= 0 ? 'Abattu par ' + chef + '.' + (pot > 0 ? ' Ta prime est tombée.' : '') + ' 30 minutes sans être repéré.' : 'Abattu par ' + chef + (parts.length > 1 ? ' et ' + (parts.length - 1) + ' autre' + (parts.length > 2 ? 's' : '') + ' : à plusieurs, tu perds moins.' : '.'))
  })
  if (totalPaye > 0) {
    atheriaHudRadioTous(server, 'primes', '« ' + parts.filter(t => payes[t[0]]).map(t => t[0]).join(' et ') + (Object.keys(payes).length > 1 ? ' ont' : ' a') + ' abattu ' + victime + ' (' + atheriaTraquePlace(rangV) + ' de la cote) : ' + totalPaye + ' bons CAF de prime. »')
    if (typeof atheriaJournal == 'function') atheriaJournal(server, 'minecraft:skeleton_skull', chef + ' a abattu ' + victime + ', ' + atheriaTraquePlace(rangV) + ' de la cote, et pris sa prime.', 'or', chef)
  }
  console.info('[Atheria traque] ' + victime + ' éliminé par ' + JSON.stringify(parts) + (abandon ? ' (déconnecté à terre)' : '') + ' : gains ' + JSON.stringify(r.gains) + ', perte ' + r.perte + ', prime ' + totalPaye + (seul ? ', seul contre plusieurs' : '') + (defense ? ', défense' : ''))
}

EntityEvents.death('minecraft:player', event => {
  try {
    var v = event.entity
    atheriaTraqueElimination(v.server, v.username, atheriaCombatCredit(v, event.source), false)
    // mort (quelle qu'en soit la cause) : se déconnecter ensuite n'est plus une fuite
    var e = atheriaTraqueEtat(v.server)
    if (e.revelee[v.username] || e.avis[v.username]) { delete e.revelee[v.username]; delete e.avis[v.username]; atheriaTraqueEcrire(v.server, e) }
  } catch (err) { console.error('[Atheria traque] élimination : ' + err) }
})

// appelé par atheria_combat_credit.js : la victime s'est déconnectée alors qu'un joueur l'avait mise à terre
function atheriaTraqueAbandon(p, credit) {
  TRAQUE.abandons[p.username] = Date.now()
  atheriaTraqueElimination(p.server, p.username, credit, true)
}

// Pour atheria_primes.js : cette mort est-elle un meurtre ? Non si c'est un duel qui a compté pour la cote, ni si la
// victime était un traqué qui portait une prime. Oui pour tout ce que la cote refuse : victime en bas du classement,
// même victime une troisième fois dans la journée, victime qui sortait d'une zone sûre, ancien allié.
function atheriaTraqueMeurtre(victime, src) {
  var credit = atheriaCombatCredit(victime, src)
  atheriaTraqueElimination(victime.server, victime.username, credit, false)      // au cas où ce script passerait après
  return !(credit.duel || credit.cible)
}

// ---------------------------------------------------------------- fuite
PlayerEvents.loggedOut(event => {
  var p = event.player, server = p.server, nom = p.username
  try { if (!server.isRunning()) return } catch (x) {}
  if (('' + p.level.dimension) === 'atheria_arene:arene') return   // tournoi : pas de fuite
  var now = Date.now(), e = atheriaTraqueEtat(server)
  delete TRAQUE.hud[nom]
  if (now - (TRAQUE.abandons[nom] || 0) < 5000) return           // déjà compté comme une élimination
  var rang = atheriaTraqueTop(server).indexOf(nom)
  var coup = atheriaCombatDernierCoup(nom)
  if (atheriaTraqueFuiteReste(server, p, e, rang, now) <= 0) return      // rien en jeu : il peut partir
  e.fuyards[nom] = { t: now, chasseur: now - coup[0] < 10 * 60 * 1000 ? coup[1] : '', rang: rang }
  atheriaTraqueEcrire(server, e)
  console.info('[Atheria traque] ' + nom + ' déconnecté en plein combat (chasseur ' + (coup[1] || 'aucun') + ')')
})

function atheriaTraqueFuites(server, e) {
  var now = Date.now(), change = false
  Object.keys(e.fuyards).forEach(nom => {
    var f = e.fuyards[nom]
    if (now - f.t < TRAQUE.fuite.retourMs) return
    delete e.fuyards[nom]; change = true
    if (atheriaTraqueEnLigne(server, nom)) return
    var c = atheriaCoteEtat(server), x = atheriaCoteDe(c, nom)
    var moins = f.rang >= 0 ? TRAQUE.rangs[f.rang].fuite : TRAQUE.fuite.horsTop
    moins = Math.max(0, Math.min(moins, x.c - COTE.plancher)) | 0
    x.c = (x.c - moins) | 0
    atheriaCoteEcrire(server, c)
    var h = typeof atheriaHonneurEtat == 'function' ? atheriaHonneurEtat(server) : null
    if (h) {
      Object.keys(h.scores || {}).forEach(cat => { var sc = h.scores[cat]; if (sc && sc[nom]) sc[nom] = Math.floor(sc[nom] * (1 - TRAQUE.fuite.points)) })
      atheriaHonneurEcrire(server, h)
    }
    var demi = Math.floor((e.pots[nom] || 0) / 2)
    if (demi > 0 && f.chasseur) {
      e.pots[nom] = (e.pots[nom] - demi) | 0
      var q = atheriaTraqueEnLigne(server, f.chasseur)
      atheriaTraquePayer(server, f.chasseur, demi, 'prime_traque_fuite', nom + ' a fui le combat : la moitié de sa prime est pour toi')
      if (q) atheriaHudBanniere(q, 'quete', 'Traque', nom + ' a fui', 'La moitié de sa prime est pour toi : ' + demi + ' bons CAF.')
    }
    atheriaHudRadioTous(server, 'primes', '« ' + nom + ' a fui le combat en se déconnectant. Sa cote baisse de ' + moins + '. »')
    if (typeof atheriaJournal == 'function') atheriaJournal(server, 'minecraft:feather', nom + ' a fui un combat en se déconnectant.', 'rouge', nom)
    console.info('[Atheria traque] fuite de ' + nom + ' : -' + moins + ' de cote')
  })
  if (change) atheriaTraqueEcrire(server, e)
}

// ---------------------------------------------------------------- tableau d'honneur (écran « honneur », HUD 1.1.21)
// [nom, prime] des traqués qui ont une prime en cours, dans l'ordre du top 3 (ancien écran, HUD 1.1.20 et avant)
function atheriaTraqueAvis(server) {
  var e = atheriaTraqueEtat(server)
  return atheriaTraqueTop(server).filter(n => e.pots[n] > 0).map(n => [n, e.pots[n]])
}

// tout ce que le nouvel écran montre : ma cote, le classement complet, les avis de recherche réunis
function atheriaTraqueTableau(server, p, cibles) {
  var c = atheriaCoteEtat(server), e = atheriaTraqueEtat(server), now = Date.now(), nom = p.username
  var actifs = atheriaCoteActifs(c, now), top = atheriaCoteTop(c, now)
  var x = atheriaCoteDe(c, nom), pal = atheriaCotePalier(x.c), pos = actifs.map(a => a[0]).indexOf(nom)
  var protege = typeof atheriaPvpProtectionMin == 'function' ? atheriaPvpProtectionMin(p) : 0
  var etatDe = n => TRAQUE.fumees.some(f => f[5] == n) ? 'Repéré à l\'instant' : atheriaTraqueEnLigne(server, n) ? 'En ligne' : 'Hors ligne'
  var avis = [], ajoute = (n, bons, motif) => {
    for (var i = 0; i < avis.length; i++) if (avis[i][0] == n) { avis[i][1] += bons; avis[i][2] += ' · ' + motif; return }
    avis.push([n, bons, motif, etatDe(n)])
  }
  top.forEach((n, r) => { if (e.pots[n] > 0) ajoute(n, e.pots[n] | 0, atheriaTraquePlace(r) + ' de la cote') })
  Object.keys(cibles || {}).forEach(n => ajoute(n, cibles[n].prime | 0, 'Premier de la semaine passée'))
  if (typeof atheriaPrimeLue == 'function') server.players.forEach(q => { var b = atheriaPrimeLue(q); if (b > 0) ajoute(q.username, b | 0, 'Abat les siens') })
  return {
    cote: {
      c: x.c, n: x.n | 0, v: x.v | 0, d: x.d | 0, rang: pos + 1, sur: actifs.length,
      palier: pal[0], nom: pal[1], seuil: pal[2], suivant: pal[3],
      provisoire: (x.n | 0) < COTE.provisoire ? COTE.provisoire - (x.n | 0) : 0,
      sansValeur: atheriaCoteSansValeur(c, nom, now), protege: protege,
      indice: e.indice ? e.indice.v : 1
    },
    liste: actifs.slice(0, 12).map(a => [a[0], a[1].c, atheriaCotePalier(a[1].c)[0], a[1].n | 0, top.indexOf(a[0]) + 1, atheriaCoteSansValeur(c, a[0], now) ? 1 : 0, atheriaTraqueEnLigne(server, a[0]) ? 1 : 0]),
    paliers: COTE.paliers.map(q => [q[1], q[0]]),
    avis: avis,
    traque: atheriaTraqueHud(server, p, e, top, (function () { var o = {}; if (top.indexOf(nom) >= 0) o[nom] = atheriaTraqueRefus(server, p, e); return o })())
  }
}

function atheriaCoteTexte(server, moi) {
  var cl = atheriaCoteClasse(server), top = atheriaTraqueTop(server), e = atheriaTraqueEtat(server), c = atheriaCoteEtat(server)
  var t = top.length ? 'Cote de combat : ' + top.map((n, i) => (i + 1) + '. ' + n + ' (' + c.j[n].c + (e.pots[n] ? ', ' + e.pots[n] + ' bons' : '') + ')').join(', ') + '.' : 'Cote de combat : pas encore de top 3.'
  var i = cl.map(x => x[0]).indexOf(moi)
  return t + (i >= 0 ? ' Ta cote : ' + cl[i][1].c + (cl[i][1].n < COTE.provisoire ? ' (provisoire)' : '') + '.' : '')
}

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('traque').requires(s => s.hasPermission(2))
    .then(C.literal('etat').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      ctx.source.sendSystemMessage(Text.of('Traque : top ' + JSON.stringify(atheriaTraqueTop(server)) + ', horloges ' + JSON.stringify(e.expo) + ' / ' + TRAQUE.periodeS + ' s' +
        ', indice ' + atheriaTraqueIndice(server, e) + ' ' + JSON.stringify(e.indice) + ', primes ' + JSON.stringify(e.pots) + ', répit ' + JSON.stringify(Object.keys(e.repit).filter(n => e.repit[n] > Date.now())) +
        ', fuyards ' + JSON.stringify(e.fuyards) + ', à terre ' + JSON.stringify(COMBAT.aTerre) + ', coups ' + JSON.stringify(COMBAT.coups) +
        ', cotes ' + JSON.stringify(atheriaCoteClasse(server).slice(0, 10).map(x => [x[0], x[1].c, x[1].n]))))
      return 1
    }))
    .then(C.literal('maintenant').executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      atheriaTraqueTop(server).forEach(n => { e.expo[n] = TRAQUE.periodeS; TRAQUE.connexions[n] = 0; delete COMBAT.sortie[n] })
      delete e.indice                     // recalcule l'indice économique
      atheriaTraqueEcrire(server, e)
      return 1
    }))
    // avant l'ouverture du serveur (ou pour une nouvelle saison) : toutes les cotes à 1000, plus aucune prime ni horloge
    .then(C.literal('raz').then(C.literal('saison').executes(ctx => {
      var server = ctx.source.server
      atheriaCoteEcrire(server, { j: {} })
      atheriaTraqueEcrire(server, { semaine: atheriaEniySemaine(), equipes: atheriaTraqueEtat(server).equipes })
      TRAQUE.fumees = []; ATHERIA_CARTE_TRAQUE = []; TRAQUE.revelerVite = {}
      COMBAT.coups = {}; COMBAT.aTerre = {}; COMBAT.rendu = {}
      server.players.forEach(p => { atheriaCoteDe(atheriaCoteEtat(server), p.username).vu = Date.now() })
      atheriaCoteEcrire(server, atheriaCoteEtat(server))
      ctx.source.sendSystemMessage(Text.of('Cote de combat et traque remises à zéro : tout le monde repart à 1000.'))
      console.info('[Atheria traque] remise à zéro de la saison par ' + ctx.source.textName)
      return 1
    })))
    .then(C.literal('expo').then(C.argument('nom', A.STRING.create(event)).then(C.argument('secondes', A.INTEGER.create(event)).executes(ctx => {
      var server = ctx.source.server, e = atheriaTraqueEtat(server)
      e.expo[A.STRING.getResult(ctx, 'nom')] = A.INTEGER.getResult(ctx, 'secondes')
      atheriaTraqueEcrire(server, e)
      return 1
    }))))
    .then(C.literal('cote').then(C.argument('nom', A.STRING.create(event)).then(C.argument('valeur', A.INTEGER.create(event)).then(C.argument('combats', A.INTEGER.create(event)).executes(ctx => {
      var server = ctx.source.server, c = atheriaCoteEtat(server), x = atheriaCoteDe(c, A.STRING.getResult(ctx, 'nom'))
      x.c = A.INTEGER.getResult(ctx, 'valeur'); x.n = A.INTEGER.getResult(ctx, 'combats'); x.vu = Date.now(); x.expo = Date.now()
      atheriaCoteEcrire(server, c)
      return 1
    }))))))
})
