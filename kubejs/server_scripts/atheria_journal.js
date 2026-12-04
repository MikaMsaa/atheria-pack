// Atheria - journal d'admin et alertes anti-triche (fil « Bloquer la triche et le grief », 01/12).
// Tout se passe sur le serveur : rien n'est installé ni lu chez les joueurs (pas de capture, pas de liste de mods,
// pas d'adresse IP, pas de chat ni de messages privés). Le serveur note ce qu'il voit déjà :
//  - blocs cassés et posés, coffres et rangements ouverts (ce qui a été pris ou déposé, et dans la base de qui),
//    objets ramassés quand un autre joueur les a lâchés, montées en véhicule, morts et meurtres, commandes,
//    connexions et déconnexions ;
//  - alertes : gain énorme de bons CAF en peu de temps (duplication), objet d'admin en survie, minage qui ne trouve
//    que du minerai (X-ray), vitesse ou vol impossibles hors véhicule, déconnexion en plein combat contre un joueur.
// Fichiers : atheria-journal/AAAA-MM-JJ.tsv (heure de Mika, UTC+4), une ligne par fait :
//   ms <tab> catégorie <tab> joueur <tab> dimension <tab> x <tab> y <tab> z <tab> texte
// Commandes (admins de ADMIN_JOURNAL.admins, ou la console) :
//   /journal ici [rayon] [heures]     qui a touché à quoi autour de toi (rayon 6, 72 h par défaut)
//   /journal joueur <nom> [heures]    ce qu'a fait un joueur (24 h)
//   /journal alertes [heures]         les alertes (72 h)
// Une alerte s'affiche aussi tout de suite chez les admins connectés. Aucune sanction automatique : l'admin juge.
var ADMIN_JOURNAL = {
  admins: ['MikaMsaa'],
  dossier: 'atheria-journal', decalageH: 4,
  tampon: [], ouverts: {}, combat: {}, gains: {}, minage: {}, mouvement: {},
  bons: { id: 'atheria:bon_caf', seuil: 400, fenetreMs: 5 * 60 * 1000 },
  objetsAdmin: /^minecraft:(command_block|chain_command_block|repeating_command_block|command_block_minecart|barrier|structure_block|structure_void|jigsaw|debug_stick|light|bedrock|knowledge_book|spawner|trial_spawner|vault)$|_spawn_egg$/,
  minerais: /(^|:)(deepslate_)?(diamond|emerald|gold|iron|redstone|lapis|copper|coal)_ore$|ancient_debris$/,
  roche: /^minecraft:(stone|deepslate|tuff|granite|diorite|andesite|calcite|netherrack|cobbled_deepslate|dirt|gravel)$/,
  prives: /^(msg|tell|w|me|teammsg|tm|r)$/
}
var ADMIN_JOURNAL_FU = Java.loadClass('org.apache.commons.io.FileUtils')

function atheriaAdminJournalDate(ms, avecHeure) {
  var d = new Date(ms + ADMIN_JOURNAL.decalageH * 3600 * 1000), z = n => (n < 10 ? '0' : '') + n
  var j = d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate())
  return avecHeure ? j + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()) : j
}

function atheriaAdminJournalFichier(jour) {
  return ADMIN_JOURNAL_FU['getFile(java.lang.String[])']([ADMIN_JOURNAL.dossier, jour + '.tsv'])
}

// cat : casse, pose, coffre, ramasse, vehicule, mort, commande, connexion, protection, alerte...
function atheriaAdminJournal(cat, texte, joueur, pos) {
  try {
    var x = '', y = '', z = '', dim = ''
    if (pos) { x = Math.floor(pos.x); y = Math.floor(pos.y); z = Math.floor(pos.z); dim = ('' + (pos.dim || '')).replace('minecraft:', '') }
    var t = ('' + texte).replace(/[\t\n\r]/g, ' ')
    ADMIN_JOURNAL.tampon.push([Date.now(), cat, joueur || '', dim, x, y, z, t].join('\t'))
    if (ADMIN_JOURNAL.tampon.length > 2000) atheriaAdminJournalEcrire()
  } catch (e) {}
}

function atheriaAdminJournalEcrire() {
  if (!ADMIN_JOURNAL.tampon.length) return
  var lignes = ADMIN_JOURNAL.tampon
  ADMIN_JOURNAL.tampon = []
  try {
    var parJour = {}
    lignes.forEach(l => { var j = atheriaAdminJournalDate(Number(l.split('\t')[0])); (parJour[j] = parJour[j] || []).push(l) })
    Object.keys(parJour).forEach(j => ADMIN_JOURNAL_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](
      atheriaAdminJournalFichier(j), parJour[j].join('\n') + '\n', 'UTF-8', true))
  } catch (e) { console.warn('[Atheria journal] écriture : ' + e) }
}

function atheriaAdminJournalPos(e) {
  return { x: e.x, y: e.y, z: e.z, dim: e.level.dimension }
}

function atheriaAdminJournalAlerte(server, texte, joueur, pos) {
  atheriaAdminJournal('alerte', texte, joueur, pos)
  console.warn('[Atheria alerte] ' + (joueur ? joueur + ' : ' : '') + texte)
  try {
    server.players.forEach(p => {
      if (ADMIN_JOURNAL.admins.indexOf('' + p.username) >= 0)
        p.tell(Text.of('[Alerte] ').red().append(Text.white((joueur ? joueur + ' : ' : '') + texte)))
    })
  } catch (e) {}
}

// propriétaire de la revendication Open Parties and Claims au point, ou ''
var ADMIN_JOURNAL_OPAC = null
function atheriaAdminJournalProprio(server, dim, x, z) {
  try {
    if (ADMIN_JOURNAL_OPAC === false) return ''
    if (!ADMIN_JOURNAL_OPAC) ADMIN_JOURNAL_OPAC = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI')
    var api = ADMIN_JOURNAL_OPAC.get(server), c = api.getServerClaimsManager().get(dim, x >> 4, z >> 4)
    if (c == null) return ''
    var u = c.getPlayerId(), info = api.getServerClaimsManager().getPlayerInfo(u)
    var nom = info ? '' + info.getPlayerUsername() : '' + u
    return nom
  } catch (e) { ADMIN_JOURNAL_OPAC = false; return '' }
}

// --- faits ---
BlockEvents.broken(event => {
  try {
    var p = event.player, b = event.block
    if (!p || !p.isPlayer()) return
    if (typeof atheriaProtectionRefuse == 'function' && atheriaProtectionRefuse(p, b)) return   // refusé, noté par la protection
    atheriaAdminJournal('casse', '' + b.id, p.username, { x: b.x, y: b.y, z: b.z, dim: b.level.dimension })
    atheriaAdminJournalMinage(p, '' + b.id, b.y)
  } catch (e) {}
})

BlockEvents.placed(event => {
  try {
    var p = event.entity, b = event.block
    if (!p || !p.isPlayer()) return
    if (typeof atheriaProtectionRefuse == 'function' && atheriaProtectionRefuse(p, b)) return
    atheriaAdminJournal('pose', '' + b.id, p.username, { x: b.x, y: b.y, z: b.z, dim: b.level.dimension })
  } catch (e) {}
})

// rangements : contenu à l'ouverture, différence à la fermeture (coffres, tonneaux, Sophisticated Storage, Create...)
function atheriaAdminJournalContenu(menu, p) {
  var c = {}, slots = menu.slots
  for (var i = 0; i < slots.size(); i++) {
    var s = slots.get(i)
    if (s.container == p.inventory) continue
    var it = s.getItem()
    if (it.isEmpty()) continue
    var id = '' + it.id
    c[id] = (c[id] || 0) + it.count
  }
  return c
}

PlayerEvents.inventoryOpened(event => {
  try {
    var p = event.player, menu = event.getInventoryContainer()
    if (!p || menu == p.inventoryMenu) return
    var hit = p.rayTrace(6), b = hit ? hit.block : null
    if (!b) return   // pas un bloc (sac à dos, PNJ, véhicule) : on ne suit que les rangements posés
    ADMIN_JOURNAL.ouverts[p.username] = { menu: menu, avant: atheriaAdminJournalContenu(menu, p), bloc: '' + b.id,
      pos: { x: b.x, y: b.y, z: b.z, dim: b.level.dimension } }
  } catch (e) {}
})

PlayerEvents.inventoryClosed(event => {
  try {
    var p = event.player, o = ADMIN_JOURNAL.ouverts[p.username]
    if (!o || o.menu != event.getInventoryContainer()) return
    delete ADMIN_JOURNAL.ouverts[p.username]
    var apres = atheriaAdminJournalContenu(o.menu, p), pris = [], mis = []
    Object.keys(o.avant).concat(Object.keys(apres)).forEach(id => {
      var d = (apres[id] || 0) - (o.avant[id] || 0)
      if (d < 0 && pris.indexOf(id) < 0) pris.push(id)
      if (d > 0 && mis.indexOf(id) < 0) mis.push(id)
    })
    if (!pris.length && !mis.length) return
    var f = l => l.map(id => Math.abs((apres[id] || 0) - (o.avant[id] || 0)) + ' ' + id.replace('minecraft:', '')).join(', ')
    var proprio = atheriaAdminJournalProprio(p.server, p.level.dimension, o.pos.x, o.pos.z)
    var chez = proprio && proprio != '' + p.username ? ' (base de ' + proprio + ')' : ''
    atheriaAdminJournal('coffre', o.bloc.replace('minecraft:', '') + chez + (pris.length ? ' | pris : ' + f(pris) : '') + (mis.length ? ' | déposé : ' + f(mis) : ''), p.username, o.pos)
  } catch (e) {}
})

// objets lâchés par un joueur et ramassés par un autre (échanges, vols sur un corps)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.ItemEntityPickupEvent$Post', event => {
  try {
    var p = event.getPlayer(), ie = event.getItemEntity(), o = ie.getOwner()
    if (!o || !o.isPlayer() || o == p) return
    var s = event.getOriginalStack()
    atheriaAdminJournal('ramasse', s.count + ' ' + s.id + ' lâchés par ' + o.username, p.username, atheriaAdminJournalPos(p))
  } catch (e) {}
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityMountEvent', event => {
  try {
    var p = event.getEntityMounting(), v = event.getEntityBeingMounted()
    if (!p || !p.isPlayer() || !v || p.level.isClientSide()) return
    atheriaAdminJournal('vehicule', (event.isMounting() ? 'monte dans ' : 'descend de ') + v.type + ' ' + ('' + v.uuid).substring(0, 8), p.username, atheriaAdminJournalPos(p))
  } catch (e) {}
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDeathEvent', event => {
  try {
    var v = event.getEntity(), a = event.getSource().actual
    if (v.level.isClientSide()) return
    if (v.isPlayer()) {
      atheriaAdminJournal('mort', 'mort (' + event.getSource().type().msgId() + (a ? ', par ' + (a.isPlayer() ? a.username : a.type) : '') + ')', v.username, atheriaAdminJournalPos(v))
      return
    }
    if (!a || !a.isPlayer()) return
    var t = '' + v.type
    if (/^(easy_npc|guardvillagers|minecraft:(villager|wandering_trader|iron_golem))/.test(t) || v.customName)
      atheriaAdminJournal('meurtre', 'a tué ' + t + (v.customName ? ' « ' + v.customName.getString() + ' »' : ''), a.username, atheriaAdminJournalPos(v))
  } catch (e) {}
})

NativeEvents.onEvent('net.neoforged.neoforge.event.CommandEvent', event => {
  try {
    var r = event.getParseResults(), p = r.getContext().getSource().getPlayer()
    if (!p) return
    var c = '' + r.getReader().getString(), nom = c.split(' ')[0].replace(/^\//, '')
    if (ADMIN_JOURNAL.prives.test(nom)) c = nom + ' (message privé, non noté)'
    atheriaAdminJournal('commande', '/' + c.substring(0, 200), p.username, atheriaAdminJournalPos(p))
  } catch (e) {}
})

PlayerEvents.loggedIn(event => {
  try { atheriaAdminJournal('connexion', 'connexion', event.player.username, atheriaAdminJournalPos(event.player)) } catch (e) {}
})

PlayerEvents.loggedOut(event => {
  try {
    var p = event.player, nom = '' + p.username
    atheriaAdminJournal('connexion', 'déconnexion', nom, atheriaAdminJournalPos(p))
    delete ADMIN_JOURNAL.ouverts[nom]
    var c = ADMIN_JOURNAL.combat[nom]
    if (c && Date.now() - c.t < 15000)
      atheriaAdminJournalAlerte(p.server, 'déconnecté en plein combat contre ' + c.contre + ' (' + Math.round((Date.now() - c.t) / 1000) + ' s après le dernier coup)', nom, atheriaAdminJournalPos(p))
    delete ADMIN_JOURNAL.combat[nom]
    delete ADMIN_JOURNAL.mouvement[nom]
  } catch (e) {}
})

// combats entre joueurs (pour la déconnexion en plein combat)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity(), a = event.getSource().actual
    if (!v.isPlayer() || !a || !a.isPlayer() || a == v || v.level.isClientSide()) return
    var now = Date.now()
    ADMIN_JOURNAL.combat['' + v.username] = { t: now, contre: '' + a.username }
    ADMIN_JOURNAL.combat['' + a.username] = { t: now, contre: '' + v.username }
  } catch (e) {}
})

// --- alertes ---
// X-ray : sous y 40, sur 30 min, beaucoup de minerai pour très peu de roche creusée
function atheriaAdminJournalMinage(p, id, y) {
  if (y > 40 || p.isCreative()) return
  var nom = '' + p.username, now = Date.now(), m = ADMIN_JOURNAL.minage[nom]
  if (!m || now - m.debut > 30 * 60 * 1000) m = ADMIN_JOURNAL.minage[nom] = { debut: now, minerai: 0, roche: 0, alerte: false }
  if (ADMIN_JOURNAL.minerais.test(id)) m.minerai++
  else if (ADMIN_JOURNAL.roche.test(id)) m.roche++
  else return
  if (!m.alerte && m.minerai >= 16 && m.minerai > 0.25 * (m.minerai + m.roche)) {
    m.alerte = true
    atheriaAdminJournalAlerte(p.server, 'minage suspect (X-ray ?) : ' + m.minerai + ' minerais pour ' + m.roche + ' blocs de roche en ' + Math.round((now - m.debut) / 60000) + ' min', nom, atheriaAdminJournalPos(p))
  }
}

function atheriaAdminJournalCompte(p, id) {
  var n = 0, inv = p.inventory
  for (var i = 0; i < inv.containerSize; i++) { var s = inv.getItem(i); if (!s.isEmpty() && ('' + s.id) == id) n += s.count }
  return n
}

ServerEvents.tick(event => {
  var server = event.server, t = server.tickCount
  if (t % 200 == 71) atheriaAdminJournalEcrire()
  // vitesse et vol, chaque seconde
  if (t % 20 == 9) server.players.forEach(p => {
    try {
      var nom = '' + p.username, m = ADMIN_JOURNAL.mouvement[nom]
      if (!m) m = ADMIN_JOURNAL.mouvement[nom] = { x: p.x, y: p.y, z: p.z, vite: 0, air: 0, dim: '' + p.level.dimension }
      var dx = p.x - m.x, dz = p.z - m.z, dy = p.y - m.y, v = Math.sqrt(dx * dx + dz * dz), dim = '' + p.level.dimension
      var libre = p.isCreative() || p.isSpectator() || p.vehicle || p.isFallFlying() || p.isPassenger() || dim != m.dim ||
        p.abilities.mayfly || p.hasEffect('minecraft:levitation') || p.hasEffect('minecraft:slow_falling') || p.isInWater() || p.onClimbable()
      if (libre) { m.vite = 0; m.air = 0 }
      else {
        // téléportation (/tp, zones, scripts) : un seul saut ; la triche dure plusieurs secondes de suite
        m.vite = v > 22 && v < 400 ? m.vite + 1 : 0
        // un joueur qui saute en boucle est en l'air à chaque relevé (un par seconde) : on ne compte que s'il n'y a
        // aucun bloc dans les 3 blocs sous ses pieds (test bêta 04/12 : fausse alerte en sautant sur la route)
        var haut = !p.onGround() && dy > -0.6
        if (haut) {
          for (var bk = 0; bk <= 3 && haut; bk++) if (!p.level.getBlockState(ATHERIA_BP.containing(p.x, p.y - bk, p.z)).isAir()) haut = false
        }
        m.air = haut ? m.air + 1 : 0
        if (m.vite == 3) atheriaAdminJournalAlerte(server, 'vitesse impossible à pied : ' + Math.round(v) + ' blocs/s pendant 3 s', nom, atheriaAdminJournalPos(p))
        if (m.air == 6) atheriaAdminJournalAlerte(server, 'reste en l\'air sans tomber depuis 6 s (vol ?)', nom, atheriaAdminJournalPos(p))
      }
      m.x = p.x; m.y = p.y; m.z = p.z; m.dim = dim
    } catch (e) {}
  })
  // bons CAF et objets d'admin, toutes les 10 s
  if (t % 200 == 133) server.players.forEach(p => {
    try {
      var nom = '' + p.username, now = Date.now()
      if (p.isCreative() || p.isSpectator()) return
      var inv = p.inventory
      for (var i = 0; i < inv.containerSize; i++) {
        var s = inv.getItem(i)
        if (!s.isEmpty() && ADMIN_JOURNAL.objetsAdmin.test('' + s.id)) {
          var cle = nom + '|' + s.id
          if (!ADMIN_JOURNAL.gains[cle]) { ADMIN_JOURNAL.gains[cle] = now; atheriaAdminJournalAlerte(server, 'objet d\'admin en survie : ' + s.count + ' ' + s.id, nom, atheriaAdminJournalPos(p)) }
        }
      }
      var n = atheriaAdminJournalCompte(p, ADMIN_JOURNAL.bons.id), g = ADMIN_JOURNAL.gains[nom]
      if (!g) g = ADMIN_JOURNAL.gains[nom] = { releves: [] }
      g.releves.push([now, n])
      while (g.releves.length && now - g.releves[0][0] > ADMIN_JOURNAL.bons.fenetreMs) g.releves.shift()
      var mini = n
      g.releves.forEach(r => { if (r[1] < mini) mini = r[1] })
      if (n - mini >= ADMIN_JOURNAL.bons.seuil && (!g.alerte || now - g.alerte > ADMIN_JOURNAL.bons.fenetreMs)) {
        g.alerte = now
        atheriaAdminJournalAlerte(server, '+' + (n - mini) + ' bons CAF en moins de ' + Math.round(ADMIN_JOURNAL.bons.fenetreMs / 60000) + ' min (' + n + ' sur lui) : duplication ?', nom, atheriaAdminJournalPos(p))
      }
    } catch (e) {}
  })
})

ServerEvents.unloaded(event => atheriaAdminJournalEcrire())

// --- recherche ---
function atheriaAdminJournalLire(heures, filtre) {
  atheriaAdminJournalEcrire()
  var now = Date.now(), depuis = now - heures * 3600 * 1000, res = []
  for (var j = Math.ceil(heures / 24) + 1; j >= 0; j--) {
    var f = atheriaAdminJournalFichier(atheriaAdminJournalDate(now - j * 86400 * 1000))
    if (!f.exists()) continue
    var lignes = ADMIN_JOURNAL_FU.readLines(f, 'UTF-8')
    for (var i = 0; i < lignes.size(); i++) {
      var c = ('' + lignes.get(i)).split('\t')
      if (c.length < 8 || Number(c[0]) < depuis) continue
      if (filtre(c)) res.push(c)
    }
  }
  return res
}

function atheriaAdminJournalMontrer(src, titre, res) {
  src.sendSystemMessage(Text.gold(titre + ' : ' + res.length + ' ligne' + (res.length > 1 ? 's' : '')))
  res.slice(-14).forEach(c => {
    var pos = c[4] !== '' ? ' ' + c[4] + ' ' + c[5] + ' ' + c[6] + (c[3] && c[3] != 'overworld' ? ' ' + c[3] : '') : ''
    src.sendSystemMessage(Text.gray(atheriaAdminJournalDate(Number(c[0]), true).substring(5) + ' ').append(Text.white(c[2] + ' ')).append(Text.yellow(c[1] + ' ')).append(Text.white(c[7])).append(Text.darkGray(pos)))
  })
  if (res.length > 14) src.sendSystemMessage(Text.darkGray('… les plus anciennes sont dans le dossier ' + ADMIN_JOURNAL.dossier + '.'))
  return 1
}

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  var Int = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')
  var Str = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
  var admin = src => { var p = src.getPlayer(); return !p || ADMIN_JOURNAL.admins.indexOf('' + p.username) >= 0 }
  var ici = (ctx, r, h) => {
    var s = ctx.source, p = s.getPlayer()
    if (!p) return 0
    var x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z), dim = ('' + p.level.dimension).replace('minecraft:', '')
    var hit = p.rayTrace(8)
    if (hit && hit.block) { x = hit.block.x; y = hit.block.y; z = hit.block.z }
    var res = atheriaAdminJournalLire(h, c => c[4] !== '' && c[3] == dim && Math.abs(c[4] - x) <= r && Math.abs(c[5] - y) <= r && Math.abs(c[6] - z) <= r)
    return atheriaAdminJournalMontrer(s, 'Autour de ' + x + ' ' + y + ' ' + z + ' (' + r + ' blocs, ' + h + ' h)', res)
  }
  var joueur = (ctx, nom, h) => atheriaAdminJournalMontrer(ctx.source, nom + ' (' + h + ' h)', atheriaAdminJournalLire(h, c => c[2].toLowerCase() == ('' + nom).toLowerCase()))
  var alertes = (ctx, h) => atheriaAdminJournalMontrer(ctx.source, 'Alertes (' + h + ' h)', atheriaAdminJournalLire(h, c => c[1] == 'alerte'))
  event.register(C.literal('journal').requires(admin)
    .then(C.literal('ici').executes(ctx => ici(ctx, 6, 72))
      .then(C.argument('rayon', Int.integer(0, 64)).executes(ctx => ici(ctx, Int.getInteger(ctx, 'rayon'), 72))
        .then(C.argument('heures', Int.integer(1, 24 * 30)).executes(ctx => ici(ctx, Int.getInteger(ctx, 'rayon'), Int.getInteger(ctx, 'heures'))))))
    .then(C.literal('joueur').then(C.argument('nom', Str.word()).executes(ctx => joueur(ctx, Str.getString(ctx, 'nom'), 24))
      .then(C.argument('heures', Int.integer(1, 24 * 30)).executes(ctx => joueur(ctx, Str.getString(ctx, 'nom'), Int.getInteger(ctx, 'heures'))))))
    .then(C.literal('alertes').executes(ctx => alertes(ctx, 72))
      .then(C.argument('heures', Int.integer(1, 24 * 30)).executes(ctx => alertes(ctx, Int.getInteger(ctx, 'heures'))))))
})
