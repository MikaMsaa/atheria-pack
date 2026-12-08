// Atheria - quêtes plus claires (Mika 7/12, retours des testeurs : « où récupérer les récompenses », « des quêtes
// accomplies sans faire exprès, on ne sait pas d'où cela vient », « pas de différence nette entre quêtes principales
// et annexes »).
// Chaque quête finie s'annonce par une page au centre de l'écran (bannière « quete » du HUD) qui dit :
//  - si c'est l'HISTOIRE ou une ANNEXE (et laquelle) ;
//  - POURQUOI elle s'est validée, quand le joueur ne l'a pas forcément vu venir (objet compté dans l'inventaire ou le
//    sac, ennemis tués, lieu trouvé, biome, statistique) ;
//  - ce qu'il a REÇU (objets posés dans l'inventaire, expérience de compétence, réputation) : les récompenses se
//    réclament toutes seules, il n'y a rien à aller chercher.
// Le bandeau de FTB Quests en haut à droite (et ses bandeaux de récompense) sont coupés côté client
// (config/ftbquests-client.snbt) : une seule annonce, la nôtre.
// Abonnement unique à FTB Quests : startup_scripts/atheria_relais.js (global.atheriaRelais.fin).
var CLARTE = {
  histoire: '655C988475622574',
  groupes: { '72E3B8495ACABA9D': 'Annexe', '6044CFD50CE210E2': 'Annexe' },
  // pas plus de 3 pages d'un coup (connexion : FTB peut valider plusieurs quêtes à la fois) ; le reste est compté
  rafale: { fenetre: 200, max: 3 },
  recents: {}
}

function clarteNet(s) {
  return String(s == null ? '' : s).replace(/[§&][0-9a-fk-or]/g, '').replace(/[★▶]/g, '').replace(/\(commence ici\)/g, '').replace(/\s+/g, ' ').trim()
}

// Nom d'objet : le serveur n'a pas les traductions, le HUD remplace [[objet:id]] par le nom dans la langue du joueur
function clarteObjet(st) {
  try {
    // munitions TaCZ : le nom vient du calibre (composant AmmoId), pas de l'objet
    if (String(st.id) == 'tacz:ammo') {
      var cal = String(st.getComponents().get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA).copyTag().getString('AmmoId'))
      return 'munitions ' + cal.replace(/^.*:/, '').replace(/_/g, ' ')
    }
  } catch (e) {}
  try {
    var h = st.getHoverName()
    var c = h.getContents()
    if (c && String(c.getClass().getSimpleName()).indexOf('Translatable') < 0) return clarteNet(h.getString())
  } catch (e) {}
  return '[[objet:' + String(st.getItem().builtInRegistryHolder().key().location()) + ']]'
}

function clarteTitre(o) {
  try { return clarteNet(o.getTitle().getString()) } catch (e) { return '' }
}

// Le surtitre de la page : « Histoire · Chapitre 1 » ou « Annexe · Les 40 archives »
function clarteSurtitre(q) {
  var ch = q.getChapter(), g = null
  try { g = ch.getGroup().getCodeString() } catch (e) {}
  var nom = clarteTitre(ch).replace(/^(Chapitre \d+) ?:.*$/, '$1')
  // court : le tampon « VALIDÉ » de la page se pose à droite du surtitre
  if (g == CLARTE.histoire) return 'Histoire · ' + nom
  try { if (ch.getGroup().isDefaultGroup()) return 'Prologue' } catch (e) {}   // 7/12 : le prologue est en tête du livre, hors groupe
  return 'Annexe · ' + nom
}

// Pourquoi la quête s'est validée : une phrase par type de tâche que le joueur n'a pas forcément vu venir.
// (les étapes d'histoire franchies en parlant à un PNJ ou en arrivant quelque part n'ont pas besoin d'explication)
function clartePourquoi(q, plusieurs) {
  var raisons = []
  q.getTasksAsList().forEach(t => {
    var type = '', titre = clarteTitre(t)
    try { type = String(t.getType().getTypeForNBT()) } catch (e) {}
    if (type == 'item') {
      var n = 1, nom = titre
      try { n = Number(t.getMaxProgress()) } catch (e) {}
      try { nom = clarteObjet(t.getItemStack()) } catch (e) {}
      raisons.push((n > 1 ? n + ' × ' : '') + nom + (plusieurs ? ' sur toi ou un allié' : ' sur toi') + ' (sac compris), compté sans être retiré')
    } else if (type == 'kill') raisons.push(titre ? titre.charAt(0).toLowerCase() + titre.slice(1) + ', c\'est fait' : 'les ennemis demandés sont tombés')
    else if (type == 'structure') raisons.push('tu es passé par ' + (titre || 'le lieu demandé'))
    else if (type == 'biome') raisons.push('tu es entré dans ' + (titre || 'la zone demandée'))
    else if (type == 'stat') raisons.push('ta statistique a atteint le seuil (' + titre + ')')
    else if (type == 'checkmark') raisons.push('coché dans le livre')
  })
  if (!raisons.length) return ''
  if (raisons.length > 2) raisons = raisons.slice(0, 2).concat(['…'])
  return 'Pourquoi : ' + raisons.join(' ; ') + '.'
}

// Ce qu'il a reçu. Les récompenses se réclament toutes seules (data.snbt : default_autoclaim_rewards).
function clarteRecu(q, server) {
  var recu = []
  q.getRewards().forEach(r => {
    var type = ''
    try { type = String(r.getType().getTypeForNBT()) } catch (e) {}
    if (type == 'item') {
      var n = 1, nom = ''
      try { n = Number(r.getCount()) } catch (e) {}
      try { nom = clarteObjet(r.getItem()) } catch (e) {}
      if (nom) recu.push((n > 1 ? n + ' × ' : '') + nom)
    } else if (type == 'xp' || type == 'xp_levels') {
      var tt = clarteTitre(r)
      if (tt) recu.push(tt)
    } else if (type == 'command') {
      var c = ''
      try {
        var nbt = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))()
        r.writeData(nbt, server.registryAccess())
        c = String(nbt.getString('command'))
      } catch (e) {}
      var m = c.match(/puffish_skills experience add \S+ \S+ (\d+)/)
      if (m) recu.push('+' + m[1] + ' XP de compétence')
      m = c.match(/scoreboard players add \S+ aura_(\w+) (\d+)/)
      if (m) recu.push('réputation ' + ({ paf: 'PAF', passeurs: 'Passeurs', goblini: 'Goblini', sud: 'Sud', enfants: 'Enfants du Choléra' }[m[1]] || m[1]) + ' +' + m[2])
    }
  })
  if (!recu.length) return ''
  if (recu.length > 4) recu = recu.slice(0, 4).concat(['…'])
  return 'Reçu : ' + recu.join(', ') + ' (dans ton inventaire, ou à tes pieds s\'il est plein).'
}

// 7/12 (joueurs qui lisent peu) : les objets reçus, pour les dessiner en grand sous la page (« id*n;… », 4 au plus)
function clarteObjetsRecus(q) {
  var l = []
  q.getRewards().forEach(r => {
    if (l.length >= 4) return
    var type = ''
    try { type = String(r.getType().getTypeForNBT()) } catch (e) {}
    try {
      if (type == 'item') {
        var st = r.getItem(), id = String(st.getItem().builtInRegistryHolder().key().location()), n = 1
        try { n = Number(r.getCount()) } catch (e) {}
        if (id == 'tacz:ammo') {
          var cal = String(st.getComponents().get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA).copyTag().getString('AmmoId'))
          if (cal) id = 'tacz:ammo[custom_data={AmmoId:"' + cal + '"}]'
        }
        l.push(id + '*' + n)
      } else if (type == 'xp' || type == 'xp_levels') l.push('minecraft:experience_bottle*1')
    } catch (e) {}
  })
  // ce qui a validé la quête, dessiné à gauche (« objet de la tâche » > « objets reçus ») : le pourquoi sans lire
  var t0 = ''
  try {
    var t = q.getTasksAsList().get(0), ty = String(t.getType().getTypeForNBT())
    if (ty == 'item') t0 = String(t.getItemStack().getItem().builtInRegistryHolder().key().location()) + '*' + Number(t.getMaxProgress())
    else if (ty == 'kill') t0 = 'minecraft:iron_sword*1'
    else if (ty == 'structure' || ty == 'biome') t0 = 'minecraft:compass*1'
  } catch (e) {}
  return (t0 ? t0 + '>' : '') + l.join(';')
}

function clarteFin(ev) {
  try {
    var q = ev.getObject()
    if (!q || q.getTasksAsList().isEmpty()) return
    var membres = ev.getOnlineMembers()
    if (membres.isEmpty()) return
    var server = membres.get(0).server
    var titre = clarteTitre(q)
    if (!titre) return
    var sur = clarteSurtitre(q)
    var texte = [clartePourquoi(q, membres.size() > 1), clarteRecu(q, server)].filter(s => s).join(' ')
    var objets = clarteObjetsRecus(q)
    if (!texte) texte = 'Ton livre de quêtes est à jour.'
    membres.forEach(p => {
      var k = String(p.uuid), now = server.tickCount, r = CLARTE.recents[k]
      if (!r || now - r.debut > CLARTE.rafale.fenetre) r = CLARTE.recents[k] = { debut: now, n: 0, tus: 0 }
      r.n++
      if (r.n > CLARTE.rafale.max) {
        r.tus++
        return
      }
      atheriaHudBanniere(p, 'quete', sur, titre, texte, objets)
    })
  } catch (e) {
    console.error('[Atheria quêtes clarté] ' + e)
  }
}

// les pages tues pendant une rafale : un seul résumé à la fin de la fenêtre
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 7) return
  Object.keys(CLARTE.recents).forEach(k => {
    var r = CLARTE.recents[k]
    if (server.tickCount - r.debut <= CLARTE.rafale.fenetre) return
    delete CLARTE.recents[k]
    if (!r.tus) return
    var p = null
    server.players.forEach(x => { if (String(x.uuid) == k) p = x })
    if (p) atheriaHudBanniere(p, 'quete', 'Quêtes accomplies', r.tus == 1 ? 'Une autre quête accomplie' : r.tus + ' autres quêtes accomplies',
      'Le détail est dans ton livre de quêtes. Les récompenses sont dans ton inventaire, ou à tes pieds s\'il était plein.')
  })
})

if (global.atheriaRelais) global.atheriaRelais.fin = clarteFin
