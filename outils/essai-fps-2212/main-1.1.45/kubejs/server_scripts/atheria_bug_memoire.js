// Atheria - mémoire des dernières secondes pour /bug (Mika 28/11 : « enregistrer les quelques secondes avant l'apparition
// d'un bug ; ils vont mettre un peu de temps à taper la commande et à screen ; certains bugs ne sont pas permanents »).
// Pour chaque joueur, le serveur garde en mémoire les 90 dernières secondes : position, vie, faim, objet en main, véhicule,
// dimension (toutes les 0,5 s), infectés autour et charge du serveur (toutes les 2 s), et chaque coup reçu ou donné, mort,
// message, commande, bloc cassé ou posé. Rien n'est écrit sur le disque tant qu'il n'y a pas de retour.
//  - Touche F8 (« Marquer un bug », mod atheria_hud) : la mémoire est figée tout de suite, le chat s'ouvre avec « /bug ».
//  - /bug : le retour joint la mémoire figée par F8 (si elle a moins de 10 min) ou, sans F8, les 90 s avant la commande.
//    Elle est écrite en clair dans atheria-bugs/memoire/<n°>.txt, avec les dernières erreurs des journaux du serveur.
//  - Les opérateurs (testeurs) envoient aussi leurs 5 dernières captures d'écran et celle de F8 :
//    atheria-bugs/captures/<n°>/ (.jpg, et .jpg.b64 en texte pour pouvoir les relire à distance).
var BUGMEM = {
  secondes: 90, marqueValideMs: 10 * 60 * 1000, rayon: 24,
  octetsMax: 2500000, imagesMax: 8,
  joueurs: {}, marques: {}, attente: {}, recus: {}
}
var BUGMEM_FU = Java.loadClass('org.apache.commons.io.FileUtils')
var BUGMEM_B64 = null
try { BUGMEM_B64 = Java.loadClass('java.util.Base64') } catch (e) { console.warn('[Atheria bug] Base64 indisponible : ' + e) }

function bugMemListe(nom) {
  var l = BUGMEM.joueurs[nom]
  if (!l) { l = []; BUGMEM.joueurs[nom] = l }
  return l
}

function bugMemAjouter(nom, texte) {
  var l = bugMemListe(nom), now = Date.now(), der = l.length ? l[l.length - 1] : null
  // la même chose plusieurs fois de suite (un cactus, du feu, un coup bloqué) : une seule ligne, avec le nombre de fois
  if (der && der[1] == texte && now - der[0] < 1500) { der[2] = (der[2] || 1) + 1; return }
  l.push([now, texte])
  var limite = now - BUGMEM.secondes * 1000
  while (l.length && l[0][0] < limite) l.shift()
}

function bugMemNom(e) {
  if (!e) return ''
  try { if (e.isPlayer()) return 'joueur ' + e.username } catch (x) {}
  var t = '' + e.type
  try { if (e.customName) t += ' « ' + e.customName.getString() + ' »' } catch (x) {}
  return t
}

// relevé toutes les 0,5 s ; une ligne seulement quand quelque chose a bougé
var BUGMEM_ETAT = {}
ServerEvents.tick(event => {
  var server = event.server, t = server.tickCount
  if (t % 10 != 3) return
  var large = t % 40 == 3
  var mspt = 0
  if (large) mspt = Math.round(atheriaBugEssai(() => server.getAverageTickTimeNanos() / 1e6, 0) * 10) / 10
  server.players.forEach(p => {
    try {
      var nom = p.username
      var main = p.mainHandItem && !p.mainHandItem.isEmpty() ? '' + p.mainHandItem.getId() : 'rien'
      var veh = p.vehicle ? '' + p.vehicle.type : ''
      var dim = ('' + p.level.dimension).replace('minecraft:', '')
      var ligne = Math.round(p.x * 10) / 10 + ' ' + Math.round(p.y * 10) / 10 + ' ' + Math.round(p.z * 10) / 10 +
        ' | vie ' + Math.round(p.health * 10) / 10 + ' faim ' + p.foodData.getFoodLevel() + ' | main ' + main +
        (veh ? ' | dans ' + veh : '') + (dim != 'overworld' ? ' | ' + dim : '')
      if (large) {
        var n = 0
        var AABB = Java.loadClass('net.minecraft.world.phys.AABB'), Mob = Java.loadClass('net.minecraft.world.entity.Mob'), R = BUGMEM.rayon
        var mobs = p.level['getEntitiesOfClass(java.lang.Class,net.minecraft.world.phys.AABB)'](Mob, new AABB(p.x - R, p.y - R, p.z - R, p.x + R, p.y + R, p.z + R))
        for (var i = 0; i < mobs.size(); i++) { var m = mobs.get(i); if (m.isAlive() && (m.isMonster() || m.tags.contains('atheria_coupeur'))) n++ }
        ligne += ' | hostiles ' + n + ' | serveur ' + mspt + ' ms/tick'
      }
      var cle = ligne.replace(/ \| hostiles.*$/, '')
      if (!large && BUGMEM_ETAT[nom] == cle) return
      BUGMEM_ETAT[nom] = cle
      bugMemAjouter(nom, ligne)
    } catch (e) {}
  })
})

// coups reçus et donnés (avant First Aid, qui répartit ensuite les dégâts sur le corps), morts
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (v.level.isClientSide()) return
    var s = event.getSource(), auteur = s.actual, direct = s.immediate
    var dmg = Math.round(event.getAmount() * 10) / 10, type = ('' + s.getType())
    if (v.isPlayer()) bugMemAjouter(v.username, 'COUP REÇU ' + dmg + ' (' + type + (auteur ? ' par ' + bugMemNom(auteur) : '') +
      (direct && direct != auteur ? ', ' + bugMemNom(direct) : '') + ') vie avant ' + Math.round(v.health * 10) / 10 + (event.isCanceled() ? ' [annulé]' : ''))
    if (auteur && auteur.isPlayer() && auteur != v) bugMemAjouter(auteur.username, 'coup donné ' + dmg + ' à ' + bugMemNom(v) + ' (' + type + ') vie avant ' + Math.round(v.health * 10) / 10)
  } catch (e) { if (!BUGMEM.erreurCoup) { BUGMEM.erreurCoup = 1; console.warn('[Atheria bug] mémoire des coups : ' + e) } }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDeathEvent', event => {
  try {
    var v = event.getEntity(), s = event.getSource(), auteur = s.actual
    if (v.isPlayer()) bugMemAjouter(v.username, 'MORT (' + s.getType() + (auteur ? ' par ' + bugMemNom(auteur) : '') + ')')
    else if (auteur && auteur.isPlayer()) bugMemAjouter(auteur.username, 'a tué ' + bugMemNom(v))
  } catch (e) {}
})

PlayerEvents.chat(event => {
  try { bugMemAjouter(event.player.username, 'chat : ' + ('' + event.message).substring(0, 200)) } catch (e) {}
})

NativeEvents.onEvent('net.neoforged.neoforge.event.CommandEvent', event => {
  try {
    var r = event.getParseResults(), src = r.getContext().getSource(), p = src.getPlayer()
    if (!p) return
    var c = '' + r.getReader().getString()
    if (c.indexOf('bug') == 0) return
    bugMemAjouter(p.username, 'commande /' + c.substring(0, 160))
  } catch (e) {}
})

BlockEvents.broken(event => {
  try { if (event.player) bugMemAjouter(event.player.username, 'bloc cassé ' + event.block.id + ' en ' + event.block.x + ' ' + event.block.y + ' ' + event.block.z) } catch (e) {}
})
BlockEvents.placed(event => {
  try { if (event.player) bugMemAjouter(event.player.username, 'bloc posé ' + event.block.id + ' en ' + event.block.x + ' ' + event.block.y + ' ' + event.block.z) } catch (e) {}
})
PlayerEvents.loggedIn(event => bugMemAjouter(event.player.username, 'connexion'))
PlayerEvents.respawned(event => bugMemAjouter(event.player.username, 'réapparition'))

// F8 et envois du client (mod atheria_hud)
NetworkEvents.dataReceived('atheria_bug', event => {
  var p = event.player, d = event.data
  if (!p || !d) return
  var t = '' + d.getString('t'), nom = p.username
  try {
    if (t == 'marque') {
      var l = bugMemListe(nom)
      BUGMEM.marques[nom] = { t: Date.now(), lignes: l.slice(), client: '' + d.getString('client') }
      bugMemAjouter(nom, '--- touche F8 « Marquer un bug » ---')
      return
    }
    var n = d.getInt('n'), att = BUGMEM.attente[nom]
    if (!att || att.n != n || Date.now() > att.jusqua) return
    var dossier = 'captures/' + atheriaBugMemNumero(n)
    // mesures du PC (mod atheria_reglages, Mika 6/12) : ajoutées à la fin du fichier du retour
    if (t == 'perf') {
      att.perf = (att.perf || 0) + 1
      if (att.perf > 4) return
      BUGMEM_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](atheriaBugFichier('memoire/' + atheriaBugMemNumero(n) + '.txt'),
        (d.getInt('i') == 0 ? '\n' : '') + d.getString('texte'), 'UTF-8', true)
      return
    }
    if (t == 'meta') {
      BUGMEM_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](atheriaBugFichier(dossier + '/client.txt'),
        'Client de ' + nom + ' : ' + d.getString('client') + '\nCaptures annoncées : ' + d.getInt('images') + '\n', 'UTF-8', false)
      return
    }
    if (t == 'image') {
      var fichier = ('' + d.getString('nom')).replace(/[^a-z0-9.\-]/gi, '')
      if (!/\.jpg$/.test(fichier)) return
      var b = '' + d.getString('d'), i = d.getInt('i'), parts = d.getInt('parts')
      att.octets = (att.octets || 0) + b.length
      if (att.octets > BUGMEM.octetsMax) return
      var cle = n + '/' + fichier, rec = BUGMEM.recus[cle]
      if (i == 0) {
        if (Object.keys(att.images || {}).length >= BUGMEM.imagesMax) return
        att.images = att.images || {}
        att.images[fichier] = 1
        rec = BUGMEM.recus[cle] = { suivant: 0 }
      }
      if (!rec || rec.suivant != i) return
      // les morceaux arrivent dans l'ordre, en base64 : ajoutés au .jpg.b64, puis le .jpg est décodé à la fin
      var b64 = atheriaBugFichier(dossier + '/' + fichier + '.b64')
      BUGMEM_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](b64, b, 'US-ASCII', i > 0)
      rec.suivant++
      if (rec.suivant < parts) return
      delete BUGMEM.recus[cle]
      var tout = BUGMEM_FU['readFileToString(java.io.File,java.lang.String)'](b64, 'US-ASCII')
      try {
        // sans faire passer d'octets par le script (Rhino les convertit mal) : texte -> flux décodé -> fichier
        var IOU = Java.loadClass('org.apache.commons.io.IOUtils')
        BUGMEM_FU.copyInputStreamToFile(BUGMEM_B64.getDecoder().wrap(IOU['toInputStream(java.lang.CharSequence,java.lang.String)']('' + tout, 'US-ASCII')), atheriaBugFichier(dossier + '/' + fichier))
      } catch (e) {
        console.warn('[Atheria bug] n°' + n + ' ' + fichier + ' gardé en base64 seulement : ' + e)
      }
      console.info('[Atheria bug] n°' + n + ' capture ' + fichier + ' (' + Math.round(('' + tout).length * 3 / 4) + ' octets)')
    }
  } catch (e) {
    console.error('[Atheria bug] envoi du client : ' + e)
  }
})

function atheriaBugMemNumero(n) {
  var s = '' + n
  while (s.length < 4) s = '0' + s
  return s
}

// lignes d'erreur récentes d'un journal (lit seulement la fin du fichier, en partant de la dernière ligne)
function atheriaBugMemErreurs(chemin, max) {
  var R = null, trouvees = []
  try {
    var fic = BUGMEM_FU['getFile(java.lang.String[])'](chemin.split('/'))
    if (!fic.exists()) return ['(pas de ' + chemin + ')']
    R = Java.loadClass('org.apache.commons.io.input.ReversedLinesFileReader').builder().setFile(fic).get()
    for (var i = 0; i < 3000 && trouvees.length < max; i++) {
      var l = R.readLine()
      if (l == null) break
      l = '' + l
      if (/\[(ERROR|ERR)\]|\/ERROR\]/.test(l) && l.indexOf('[Atheria bug]') < 0 && trouvees.indexOf(l.substring(0, 300)) < 0) trouvees.unshift(l.substring(0, 300))
    }
    if (!trouvees.length) trouvees.push('(aucune dans les 3000 dernières lignes)')
    return trouvees
  } catch (e) {
    return ['(lecture de ' + chemin + ' impossible : ' + e + ')']
  } finally {
    try { if (R) R.close() } catch (e) {}
  }
}

// appelée par atheria_bug.js une fois le retour n enregistré ; renvoie un petit résumé pour la ligne du retour
function atheriaBugMemoire(p, n, r) {
  var nom = p.username, now = Date.now(), m = BUGMEM.marques[nom]
  var avecMarque = m && now - m.t < BUGMEM.marqueValideMs
  var lignes = avecMarque ? m.lignes : bugMemListe(nom).slice()
  var ref = avecMarque ? m.t : now
  var heure = ms => { var d = new Date(ms + 4 * 3600 * 1000); return d.toISOString().substring(11, 19) }
  var t = []
  t.push('Retour n°' + n + ' de ' + nom + ', ' + r.date_reunion + ' (Réunion), ' + r.date_paris + ' (Paris)')
  t.push('Catégorie : ' + r.categorie + ' ; texte : ' + r.texte)
  t.push('Position au moment du /bug : ' + r.position.join(' ') + ' (' + r.dimension + ')' + (r.lieu ? ', ' + r.lieu : ''))
  t.push(avecMarque ? 'Touche F8 appuyée à ' + heure(m.t) + ' (Réunion), retour tapé ' + Math.round((now - m.t) / 1000) + ' s plus tard. Mémoire des ' + BUGMEM.secondes + ' s avant F8 :'
    : 'Sans F8 : mémoire des ' + BUGMEM.secondes + ' s avant la commande (le temps de la taper compris) :')
  t.push('')
  var fois = l => l[2] ? ' (x' + l[2] + ')' : ''
  lignes.forEach(l => t.push((Math.round((l[0] - ref) / 100) / 10).toFixed(1) + ' s\t' + heure(l[0]) + '\t' + l[1] + fois(l)))
  if (avecMarque) {
    t.push('')
    t.push('Entre F8 et le /bug :')
    bugMemListe(nom).filter(l => l[0] > m.t).forEach(l => t.push('+' + (Math.round((l[0] - ref) / 100) / 10).toFixed(1) + ' s\t' + heure(l[0]) + '\t' + l[1] + fois(l)))
    if (m.client) { t.push(''); t.push('Client au moment de F8 : ' + m.client) }
    delete BUGMEM.marques[nom]
  }
  t.push('')
  t.push('Dernières erreurs du journal KubeJS (logs/kubejs/server.log) :')
  atheriaBugMemErreurs('logs/kubejs/server.log', 8).forEach(l => t.push('  ' + l))
  t.push('Dernières erreurs du journal du serveur (logs/latest.log) :')
  atheriaBugMemErreurs('logs/latest.log', 8).forEach(l => t.push('  ' + l))
  var fichier = 'memoire/' + atheriaBugMemNumero(n) + '.txt'
  BUGMEM_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](atheriaBugFichier(fichier), t.join('\n') + '\n', 'UTF-8', false)
  var coups = lignes.filter(l => l[1].indexOf('COUP REÇU') == 0).length
  var resume = { memoire: BUG.dossier + '/' + fichier, marque_f8: !!avecMarque, coups_recus_avant: coups }
  // tous les joueurs envoient leurs captures (Mika 5/12 : voir aussi ce que le joueur voyait ; avant : opérateurs seulement)
  {
    BUGMEM.attente[nom] = { n: n, jusqua: now + 120000, octets: 0, images: {} }
    resume.captures = BUG.dossier + '/captures/' + atheriaBugMemNumero(n) + '/'
    atheriaHud(p, { t: 'bug_captures', n: n })
    // mesures du PC (processeur, mémoire, réglages, images/s seconde par seconde, journal du jeu) : mod atheria_reglages
    try { p.sendData('atheria_bug_perf', { n: n }) } catch (e) { console.warn('[Atheria bug] demande des mesures : ' + e) }
  }
  return resume
}
