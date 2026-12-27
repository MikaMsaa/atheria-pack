// Atheria - protéger les joueurs tranquilles des malveillants (Mika 26/12 : « certains ont des idées très malveillantes
// qui pourraient gâcher l'expérience de jeu des joueurs non compétitifs, comme le spawn kill »).
// S'ajoute à la protection des 3 premières heures (atheria_pvp_debutant.js) et vaut ensuite pour tout le monde :
//  1. BOUCLIER À LA RÉAPPARITION : 1 min sans dégât d'aucun joueur. Les monstres, eux, blessent comme d'habitude (Mika 26/12 :
//     « seulement par les joueurs et non les mobs pour ne pas en abuser »). Attaquer un joueur y met fin, et ce premier coup ne porte pas.
//  2. MÊME TUEUR, MÊME VICTIME : le tueur et son alliance ne peuvent pas la reblesser pendant REPIT.tueurMin minutes, sauf si
//     elle attaque quelqu'un. 0 = règle éteinte : choix de Mika le 26/12 (carte), ne pas la rallumer sans lui.
//  3. PORTE DU DISTRICT, HAMEAU ET CHEMIN DE LA RN1 : aucun combat entre joueurs. Celui qui vient de blesser un joueur (30 s)
//     n'y est pas à l'abri.
//  4. PIÈGES : mine sans effet sur un joueur protégé (3 h ou répit) ; lave, feu, TNT et mine refusés tout près d'un
//     joueur qu'on n'a pas le droit de blesser, et partout aux abords de la porte et du hameau.
//  5. L'ANIMAL apprivoisé d'un joueur qu'on ne peut pas blesser (ou qui est déconnecté) ne se blesse pas non plus.
// Pas de répit ni de porte pour qui a choisi le risque : recherché (prime), porteur de contrebande, joueur dans la zone d'un
// avant-poste ou d'un largage. Arène, nuit du CHM et porteur de caisse du convoi : écartés avant, dans atheriaPvpBloque.
var REPIT = {
  tousMin: 1, tueurMin: 0, riposteMs: 30000, contesteRayon: 48, dangerRayon: 5,
  donne: {},      // nom -> heure du dernier coup porté à un joueur
  UUID: Java.loadClass('java.util.UUID'),
  danger: /^(minecraft:(lava_bucket|flint_and_steel|fire_charge|tnt|tnt_minecart)|landmines:.*)$/
}

function atheriaRepitPorte(p) {
  if (typeof atheriaZoneSure != 'function') return false
  var zs = atheriaZoneSure(p.level, p.x, p.z)
  return zs != null && !!zs.monstresSeulement
}

// ces endroits se disputent : y être, c'est accepter le combat (sinon un joueur en répit prendrait l'avant-poste sans risque)
function atheriaRepitConteste(p, sansLargage) {
  if (('' + p.level.dimension) != 'minecraft:overworld') return false
  var r2 = REPIT.contesteRayon * REPIT.contesteRayon, pres = (x, z) => (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < r2
  if (typeof AP == 'object') { var e = atheriaApEtat(p.server); if (AP.lieux.some(l => { var c = atheriaApCentre(l, e[l[0]]); return pres(c[0], c[1]) })) return true }
  return !sansLargage && typeof atheriaLargEtat == 'function' && atheriaLargEtat(p.server).caisses.some(c => pres(c.x, c.z))
}

// les tueurs dont p est à l'abri : { uuid: heure de fin }
function atheriaRepitTueurs(p) {
  var r = {}, now = Date.now()
  String(p.persistentData.getString('atheria_repit_tueurs') || '').split(',').forEach(t => { var c = t.split('='); if (c.length == 2 && Number(c[1]) > now) r[c[0]] = Number(c[1]) })
  return r
}

function atheriaRepitEnCours(p) {
  return p.persistentData.getLong('atheria_repit_tous') > Date.now() || Object.keys(atheriaRepitTueurs(p)).length > 0
}

function atheriaRepitMin(fin) { return Math.max(1, Math.ceil((fin - Date.now()) / 60000)) + ' min' }

// il a choisi le risque : recherché, ou porteur de contrebande
function atheriaRepitExpose(p) { return p.tags.contains('atheria_recherche') || p.persistentData.getLong('atheria_noir_fin') > Date.now() }

// pourquoi ce coup entre deux joueurs est refusé, ou '' (appelé par atheriaPvpBloque)
function atheriaRepitRaison(victime, auteur) {
  var now = Date.now()
  var paix = typeof atheriaPaixRaison == 'function' ? atheriaPaixRaison(victime, auteur) : ''
  if (paix) return paix
  if (atheriaRepitExpose(victime)) return ''
  if (now - (REPIT.donne[victime.username] || 0) > REPIT.riposteMs && (atheriaRepitPorte(victime) || atheriaRepitPorte(auteur)))
    return 'Pas de combat entre joueurs ici : tu es aux abords d\'un lieu sûr.'
  if (!atheriaRepitEnCours(victime) || atheriaRepitConteste(victime)) return ''
  var tous = victime.persistentData.getLong('atheria_repit_tous')
  if (tous > now) return victime.username + ' vient de réapparaître : laisse-lui une minute.'
  var t = atheriaRepitTueurs(victime)
  for (var u in t) {
    if (u == String(auteur.uuid) || atheriaMemeAlliance(auteur, { uuid: REPIT.UUID.fromString(u) })) return 'Tu as déjà abattu ' + victime.username + ' : laisse-lui ' + atheriaRepitMin(t[u]) + '.'
  }
  return ''
}

// ce que lit celui dont le coup est refusé (ici et à l'exécution d'un joueur à terre, atheria_portage.js). Écrit ici : si la copie de secours
// d'atheria_pvp_debutant.js du kit de remise à neuf était renvoyée, l'exécution d'un joueur protégé resterait refusée.
function atheriaPvpRaison(victime, auteur) {
  var mv = atheriaPvpProtectionMin(victime), ma = atheriaPvpProtectionMin(auteur)
  if (ma > 0) return 'Tu es encore protégé pendant ' + atheriaPvpDuree(ma) + ' : pas de combat entre joueurs.'
  if (mv > 0) return victime.username + ' vient d\'arriver : protégé encore ' + atheriaPvpDuree(mv) + '.'
  return atheriaRepitRaison(victime, auteur)
}

// un coup porte sur un autre joueur (appelé par atheria_combat_credit.js) : fin du répit de celui qui frappe. Vrai si ce premier
// coup est à annuler : sans cela, le bouclier laissait viser tranquillement et tirer le premier.
function atheriaRepitAttaque(auteur, victime) {
  if (atheriaMemeAlliance(auteur, victime)) return false
  REPIT.donne[auteur.username] = Date.now()
  if (!atheriaRepitEnCours(auteur)) return false
  auteur.persistentData.remove('atheria_repit_tous')
  auteur.persistentData.remove('atheria_repit_tueurs')
  atheriaHudAction(auteur, 'minecraft:iron_sword', 'Tu attaques : les autres joueurs peuvent de nouveau te blesser.', 'ambre')
  return true
}

EntityEvents.death('minecraft:player', event => {
  if (!REPIT.tueurMin) return
  var v = event.entity
  if (('' + v.level.dimension) == 'atheria_arene:arene') return
  if (typeof atheriaChmCombat == 'function' && atheriaChmCombat(v, null)) return
  // le crédit d'une mort est rendu à l'identique pendant 5 s : le lire ici ne prend rien aux primes
  var c = atheriaCombatCredit(v, event.source), noms = Object.keys(c.degats)
  if (c.acheve) noms.push(c.acheve)
  var now = Date.now(), t = atheriaRepitTueurs(v), n = 0
  noms.forEach(nom => {
    var k = v.server.getPlayerList().getPlayerByName(nom)
    if (!k || atheriaMemeAlliance(k, v)) return
    t[String(k.uuid)] = now + REPIT.tueurMin * 60000; n++
  })
  if (!n) return
  v.persistentData.putString('atheria_repit_tueurs', Object.keys(t).map(u => u + '=' + t[u]).join(','))
})

PlayerEvents.respawned(event => {
  var nom = '' + event.player.username, server = event.server
  try { if (event.endConquered) return } catch (e) {}
  // 5 ticks : après les scripts qui replacent le joueur (hameau 1, attaque 2, CHM 3)
  server.scheduleInTicks(5, () => {
    var p = server.getPlayerList().getPlayerByName(nom)
    if (!p || !p.isAlive() || p.isCreative() || p.isSpectator() || ('' + p.level.dimension) == 'atheria_arene:arene') return
    p.persistentData.putLong('atheria_repit_tous', Date.now() + REPIT.tousMin * 60000)
    // rien à annoncer là où aucun joueur ne pouvait déjà le blesser (3 premières heures, zone sûre, attaque de Longoni)
    if (atheriaPvpProtectionMin(p) > 0 || atheriaZoneInvulnerable(p.level, p.x, p.z) || (typeof atheriaSiegeEnCours == 'function' && atheriaSiegeEnCours())) return
    var tueur = Object.keys(atheriaRepitTueurs(p)).length > 0
    atheriaHudAction(p, 'minecraft:shield', 'Bouclier : aucun joueur ne te blesse pendant ' + REPIT.tousMin + ' min' + (tueur ? ', ton tueur pendant ' + REPIT.tueurMin + ' min' : '') + ', sauf si tu attaques. Les infectés, si.', 'vert')
  })
})

// une mine n'a pas d'auteur, et son bloc a déjà disparu quand elle blesse : on garde l'endroit des 300 dernières posées
// (tableau de textes « x,y,z », enregistré avec le monde)
function atheriaRepitMines(server) { return String(server.persistentData.getString('atheria_mines_posees') || '').split(';').filter(m => m) }
function atheriaRepitMinePosee(server, x, y, z) {
  var l = atheriaRepitMines(server); l.push(x + ',' + y + ',' + z)
  server.persistentData.putString('atheria_mines_posees', l.slice(-300).join(';'))
}
BlockEvents.placed(event => {
  var b = event.block
  if (('' + b.id).indexOf('landmines:') == 0) atheriaRepitMinePosee(b.level.server, b.x, b.y, b.z)
})
function atheriaRepitMine(v) {
  return atheriaRepitMines(v.server).some(m => { var c = m.split(','); return Math.abs(v.x - c[0] - 0.5) < 5 && Math.abs(v.y - c[1]) < 4 && Math.abs(v.z - c[2] - 0.5) < 5 })
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (v.level.isClientSide()) return
    var s = event.getSource(), a = s.actual
    if (v.isPlayer()) {
      if (a == null && /explosion|arrow|[Ff]ire/.test('' + s.getType()) && (atheriaPvpProtectionMin(v) > 0 || atheriaRepitEnCours(v) || (typeof atheriaPaisible == 'function' && atheriaPaisible(v.server, v.uuid) && !atheriaPaixExpose(v))) && atheriaRepitMine(v)) { event.setCanceled(true); v.clearFire() }
      return
    }
    if (!a || !a.isPlayer() || typeof v.getOwnerUUID != 'function') return
    var u = v.getOwnerUUID()
    if (u == null || String(u) == String(a.uuid)) return
    var m = v.level.getServer().getPlayerList().getPlayer(u)
    if (m ? !atheriaPvpBloque(m, a) : atheriaMemeAlliance(a, { uuid: u })) return
    event.setCanceled(true)
    atheriaPvpRappel(a, 'Cet animal est à ' + (m ? m.username : 'un joueur absent') + ' : tu ne peux pas le blesser.')
  } catch (x) { console.error('[Atheria répit] dégâts : ' + x) }
})

// vrai si p allait mettre le feu, verser de la lave ou poser une mine contre quelqu'un qu'il n'a pas le droit de blesser
function atheriaRepitDanger(p, id) {
  if (!REPIT.danger.test('' + id) || !p || !p.isPlayer() || atheriaProtectionLibre(p)) return false
  if (atheriaRepitPorte(p)) { atheriaPvpRappel(p, 'Ni feu, ni lave, ni mine aux abords d\'un lieu sûr.'); return true }
  var r2 = REPIT.dangerRayon * REPIT.dangerRayon
  var q = p.server.players.toArray().find(j => String(j.uuid) != String(p.uuid) && j.isAlive() && !j.isSpectator() && !j.isCreative() && String(j.level.dimension) == String(p.level.dimension)
    && j.distanceToSqr(p) < r2 && atheriaPvpBloque(j, p) && !atheriaMemeAlliance(j, p))
  if (!q) return false
  atheriaPvpRappel(p, 'Trop près de ' + q.username + ' pour du feu, de la lave ou une mine.')
  return true
}
;['RightClickBlock', 'RightClickItem'].forEach(t => NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$' + t, event => {
  try {
    var p = event.getEntity()
    if (p.level.isClientSide()) return
    if (typeof atheriaTorcheClic == 'function' && atheriaTorcheClic(p, event.getItemStack(), t == 'RightClickBlock' ? p.level.getBlock(event.getPos()) : null)) return
    if (!atheriaRepitDanger(p, event.getItemStack().id)) return
    event.setCanceled(true)
    atheriaProtectionResync(p)
  } catch (x) { console.error('[Atheria répit] pose : ' + x) }
}))
