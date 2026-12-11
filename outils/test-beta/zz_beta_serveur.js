// TEST BETA (copie Atheria-test-beta seulement, jamais dans le pack) : outils serveur du joueur-robot.
// /zzbeta q <chapitres,...>   une etape de quete (resultat dans persistentData zzbeta_r)
// /zzbeta pnj <tag>          cherche le PNJ de quete (entite, distance a sa place)
// /zzbeta audit              objets et commandes du pack (registre + analyse des commandes)
// /zzbeta etat               resume du joueur (quetes faites, tags, position)
var ZB = { essais: {}, forces: [], J: null, quetesFaites: 0 }
function zbJ() {
  if (!ZB.J) ZB.J = {
    SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase'),
    IS: Java.loadClass('net.minecraft.world.item.ItemStack'),
    BR: Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'),
    RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
    AABB: Java.loadClass('net.minecraft.world.phys.AABB')
  }
  return ZB.J
}
function zbLog(t) { console.info('[BETA] ' + t) }
function zbObj(code) { var J = zbJ(); return J.SQF.INSTANCE.get(J.QOB.parseCodeString(code)) }
function zbRes(p, o) { p.persistentData.putString('zzbeta_r', JSON.stringify(o)) }

// PNJ de quete par tag, autour de sa place
function zbPnj(p, tag) {
  var J = zbJ(), place = null
  BETA_D.pnj.forEach(e => { if (e.tag == tag) place = e })
  var lv = p.server.getLevel('minecraft:overworld'), meilleur = null, dist = 1e9, n = 0
  var cx = place ? place.x : p.x, cz = place ? place.z : p.z, cy = place ? place.y : p.y
  lv.getEntities(null, new J.AABB(cx - 40, cy - 20, cz - 40, cx + 40, cy + 20, cz + 40)).forEach(e => {
    if (!e.tags.contains(tag)) return
    n++
    var d = Math.sqrt((e.x - cx) * (e.x - cx) + (e.z - cz) * (e.z - cz))
    if (d < dist) { dist = d; meilleur = e }
  })
  return { tag: tag, place: place, entite: meilleur ? meilleur.getId() : -1, nombre: n, ecart: meilleur ? Math.round(dist * 10) / 10 : -1,
    pos: meilleur ? [Math.round(meilleur.x * 10) / 10, Math.round(meilleur.y * 10) / 10, Math.round(meilleur.z * 10) / 10] : null, type: meilleur ? '' + meilleur.getType() : '' }
}

function zbDialoguePour(stage) {
  var l = BETA_D.qui_donne[stage]
  if (!l || !l.length) return null
  for (var i = 0; i < l.length; i++) {
    var did = l[i][0], tag = 'dialogue.' + did, place = null
    BETA_D.pnj.forEach(e => { if (e.tag == tag) place = e })
    if (place) return { did: did, tag: tag, ou: l[i][1], place: place }
  }
  return { did: l[0][0], tag: 'dialogue.' + l[0][0], ou: l[0][1], place: null }
}

function zbForcerTache(p, td, t, raison) {
  try { td.setProgress(t, t.getMaxProgress()); ZB.forces.push(raison); zbLog('FORCE tache ' + t + ' : ' + raison) } catch (e) { zbLog('ERREUR force ' + t + ' ' + e) }
}

function zbReclamer(p, td, q) {
  var n = 0
  q.getRewards().forEach(r => {
    try {
      if (!td.isRewardClaimed(p.uuid, r)) { td.claimReward(p, r, true); n++ }
    } catch (e) { zbLog('ERREUR recompense ' + q + ' ' + r + ' : ' + e) }
  })
  return n
}

// une etape de quete : la premiere quete ouverte et non finie des chapitres demandes
function zbQuete(p, chapitres) {
  var J = zbJ(), td = J.TD.get(p), cible = null
  for (var i = 0; i < BETA_D.quetes.length && !cible; i++) {
    var e = BETA_D.quetes[i]
    if (chapitres.indexOf(e.ch) < 0) continue
    var q = zbObj(e.id)
    if (!q) { if (!ZB.essais['abs' + e.id]) { ZB.essais['abs' + e.id] = 1; zbLog('QUETE ABSENTE du fichier ' + e.id + ' ' + e.titre) } continue }
    if (td.isCompleted(q)) {
      if (!ZB.essais['fini' + e.id]) { ZB.essais['fini' + e.id] = 1; var r0 = zbReclamer(p, td, q); ZB.quetesFaites++; zbLog('QUETE FINIE ' + e.ch + ' ' + e.id + ' « ' + e.titre + ' » recompenses reclamees ' + r0) }
      continue
    }
    if (!td.canStartTasks(q)) continue
    cible = e
  }
  if (!cible) { zbRes(p, { fin: true, faites: ZB.quetesFaites }); zbLog('QUETES plus rien d\'ouvert dans ' + chapitres.join(',')); return }
  var q = zbObj(cible.id), essai = (ZB.essais[cible.id] || 0) + 1
  ZB.essais[cible.id] = essai
  var res = { quete: cible.id, titre: cible.titre, ch: cible.ch, essai: essai, actions: [] }
  zbLog('QUETE ' + cible.ch + ' ' + cible.id + ' « ' + cible.titre + ' » essai ' + essai)
  // robot seulement : place dans l'inventaire (on garde les objets d'histoire atheria:*)
  if (essai == 1) {
    var inv = p.getInventory(), vides = 0
    for (var s = 0; s < 36; s++) if (inv.getItem(s).isEmpty()) vides++
    if (vides < 10) {
      var ot = 0
      for (var s2 = 0; s2 < 36; s2++) { var it = inv.getItem(s2); if (!it.isEmpty() && ('' + J.BR.ITEM.getKey(it.getItem())).indexOf('atheria:') != 0) { inv.setItem(s2, J.IS.EMPTY); ot++ } }
      zbLog('  inventaire plein (' + vides + ' places) : ' + ot + ' piles hors histoire retirees')
    }
  }
  q.getTasks().forEach(t => {
    if (td.isCompleted(t)) return
    var d = null, tid = '' + t.getCodeString()
    cible.taches.forEach(x => { if (x.id == tid) d = x })
    var type = d ? d.type : '?'
    if (essai >= 3) { zbForcerTache(p, td, t, 'bloquee apres 2 essais ' + cible.titre + ' / ' + type + ' ' + JSON.stringify(d)); res.actions.push('force'); return }
    if (type == 'item' && d.item) {
      var nb = Math.min(Number(d.count || 1), 64 * 9)
      if (essai == 1) { p.server.runCommandSilent('give ' + p.username + ' ' + d.item + ' ' + nb); zbLog('  donne ' + nb + ' ' + d.item + (d.comp ? ' (objet avec composants : peut ne pas compter)' : '')) }
      p.server.scheduleInTicks(10, () => { try { t.submitTask(td, p, J.IS.EMPTY) } catch (e) { zbLog('  ERREUR submit ' + e) } })
      res.actions.push('objet ' + d.item)
    } else if (type == 'kill' && d.entity) {
      var v = (d.value || 1)
      for (var k = 0; k < Math.min(v, 5); k++) {
        p.server.runCommandSilent('execute at ' + p.username + ' run summon ' + d.entity + ' ~3 ~ ~ {Tags:["zzbeta_cible"],PersistenceRequired:1b}')
      }
      ;[5, 12, 19, 26, 33].forEach(dt => p.server.scheduleInTicks(dt, () => p.server.runCommandSilent('execute as @e[tag=zzbeta_cible] run damage @s 1000 minecraft:player_attack by ' + p.username)))
      p.server.scheduleInTicks(45, () => p.server.runCommandSilent('kill @e[tag=zzbeta_cible]'))
      if (v > 5) p.server.scheduleInTicks(15, () => { try { td.setProgress(t, t.getMaxProgress()) } catch (e) {} })
      res.actions.push('tuer ' + d.entity + ' x' + v)
      zbLog('  tue ' + v + ' ' + d.entity)
    } else if (type == 'gamestage' && d.stage) {
      var dl = zbDialoguePour(d.stage)
      if (dl && dl.place && essai <= 2) {
        res.parler = { did: dl.did, tag: dl.tag, ou: dl.ou, x: dl.place.x, y: dl.place.y, z: dl.place.z, regard: dl.place.regard, stage: d.stage }
        res.actions.push('parler ' + dl.did + ' (' + dl.ou + ') pour ' + d.stage)
        zbLog('  etape ' + d.stage + ' : parler a ' + dl.did + ' (' + dl.ou + ')')
      } else {
        p.addTag(d.stage)
        ZB.forces.push('etape ' + d.stage + ' (donnee par un script ou un evenement, pas par un dialogue) pour ' + cible.titre)
        zbLog('  etape ' + d.stage + ' ajoutee directement (source : script/evenement' + (dl ? ', dialogue ' + dl.did + ' sans place' : '') + ')')
        res.actions.push('tag ' + d.stage)
      }
    } else if (type == 'checkmark') {
      zbForcerTache(p, td, t, 'case a cocher ' + cible.titre); res.actions.push('coche')
    } else {
      zbForcerTache(p, td, t, type + ' ' + JSON.stringify(d) + ' (' + cible.titre + ')'); res.actions.push('force ' + type)
    }
  })
  zbRes(p, res)
}

function zbAudit(p) {
  var J = zbJ(), manq = [], nbo = 0
  BETA_D.objets.forEach(id => {
    nbo++
    try { if (!J.BR.ITEM.containsKey(J.RL.parse(id))) manq.push(id) } catch (e) { manq.push(id + ' (' + e + ')') }
  })
  zbLog('AUDIT objets : ' + nbo + ' references, ' + manq.length + ' inconnues : ' + manq.join(' '))
  var disp = p.server.getCommands().getDispatcher(), src = p.createCommandSourceStack().withPermission(4).withSuppressedOutput(), ko = 0, n = 0
  BETA_D.commandes.forEach(c => {
    var cmd = ('' + c.cmd).replace(/^\//, '').replace(/\{joueur\}|\{p\}/g, p.username).replace(/\{pnj\}/g, '@s').replace(/\{[a-z_]+\}/g, '1')
    n++
    try {
      var r = disp.parse(cmd, src)
      var reste = r.getReader().canRead()
      var ex = r.getExceptions()
      if (reste || !ex.isEmpty()) { ko++; zbLog('AUDIT commande KO [' + c.src + '] ' + cmd + ' -> ' + (ex.isEmpty() ? 'non comprise a partir de « ' + r.getReader().getRemaining() + ' »' : ex)) }
    } catch (e) { ko++; zbLog('AUDIT commande KO [' + c.src + '] ' + cmd + ' -> ' + e) }
  })
  zbLog('AUDIT commandes : ' + n + ' analysees, ' + ko + ' incomprises')
}

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('zzbeta').requires(s => s.hasPermission(2))
    .then(C.literal('q').then(C.argument('ch', A.STRING.create(event)).executes(ctx => {
      var p = ctx.source.player
      try { zbQuete(p, ('' + A.STRING.getResult(ctx, 'ch')).split('+')) } catch (e) { zbLog('ERREUR q ' + e); zbRes(p, { erreur: '' + e }) }
      return 1
    })))
    .then(C.literal('pnj').then(C.argument('tag', A.STRING.create(event)).executes(ctx => {
      var p = ctx.source.player
      try { var r = zbPnj(p, '' + A.STRING.getResult(ctx, 'tag')); zbRes(p, r) } catch (e) { zbLog('ERREUR pnj ' + e); zbRes(p, { erreur: '' + e }) }
      return 1
    })))
    .then(C.literal('audit').executes(ctx => { try { zbAudit(ctx.source.player) } catch (e) { zbLog('ERREUR audit ' + e) } return 1 }))
    .then(C.literal('recettes').executes(ctx => { try { zbRecettes(ctx.source.server) } catch (e) { zbLog('ERREUR recettes ' + e) } return 1 }))
    .then(C.literal('forces').executes(ctx => { zbLog('FORCES ' + ZB.forces.length + ' : ' + ZB.forces.join(' | ')); return 1 }))
  )
})

// journal des evenements utiles au rapport
EntityEvents.death(event => {
  var e = event.entity
  if (e.isPlayer()) zbLog('MORT joueur ' + e.username + ' a ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) + ' cause ' + event.source.getType())
})
PlayerEvents.respawned(event => {
  var p = event.player
  p.server.scheduleInTicks(5, () => zbLog('REAPPARITION a ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' inventaire ' + p.inventory.countNonEmpty() + ' piles'))
})

// tout degat recu par le joueur (pour comprendre « Impossible pendant un combat »)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post', ev => {
  try {
    var e = ev.getEntity()
    if (!e.isPlayer()) return
    var s = ev.getSource(), a = s.actual
    zbLog('DEGAT joueur : ' + s.getType() + ' par ' + (a ? a.getType() : 'personne') + ' montant ' + ev.getNewDamage() + ' a ' + Math.round(e.getX()) + ' ' + Math.round(e.getY()) + ' ' + Math.round(e.getZ()))
  } catch (x) { zbLog('ERREUR degat ' + x) }
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', ev => {
  try {
    var e = ev.getEntity()
    if (!e.isPlayer()) return
    var s = ev.getSource(), a = s.actual
    zbLog('DEGAT ENTRANT joueur : ' + s.getType() + ' par ' + (a ? a.getType() : 'personne') + ' montant ' + ev.getAmount())
  } catch (x) { zbLog('ERREUR degat entrant ' + x) }
})

// recettes : pour chaque objet demande par une quete, les recettes qui le produisent (type, ingredients) et les ingredients casses
function zbRecettes(srv) {
  var BR = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'), ra = srv.registryAccess(), par = {}, n = 0, err = 0
  srv.getRecipeManager().getRecipes().forEach(h => {
    n++
    var etape = 'valeur'
    try {
      var r = h.value(); etape = 'resultat'
      var st = r.getResultItem(ra)
      if (!st || st.isEmpty()) return
      etape = 'identifiant'
      var id = '' + st.getItem().builtInRegistryHolder().key().location(), ing = [], casse = false
      if (!par[id]) par[id] = []
      var x = { t: '?', id: '' + h.id(), ing: ing, casse: false }
      par[id].push(x)
      etape = 'type'; x.t = '' + r.getType()
      etape = 'ingredients'
      var li = r.getIngredients()
      for (var k = 0; k < li.size(); k++) { var its = li.get(k).getItems(); if (its.length == 0) { if (!li.get(k).isEmpty()) x.casse = true; continue } ing.push(('' + its[0].getItem().builtInRegistryHolder().key().location()) + (its.length > 1 ? '(+' + (its.length - 1) + ')' : '')) }
    } catch (e) { err++; if (err <= 4) zbLog('RECETTES erreur a l etape ' + etape + ' : ' + e) }
  })
  zbLog('RECETTES erreurs ' + err)
  zbLog('RECETTES chargees ' + n)
  var vus = {}
  BETA_D.quetes.forEach(q => q.taches.forEach(t => {
    if (t.type != 'item' || !t.item || vus[t.item]) return
    vus[t.item] = 1
    var l = par[t.item] || [], existe = true; try { existe = Item.exists(t.item) } catch (e) {}
    var txt = l.slice(0, 3).map(x => x.t.replace('minecraft:', '') + (x.casse ? ' INGREDIENT VIDE' : '') + ' [' + x.ing.slice(0, 9).join(', ') + ']').join(' ; ')
    zbLog('RECETTE ' + t.item + (existe ? '' : ' OBJET INCONNU') + ' : ' + l.length + ' recette(s) ' + txt)
    // deuxieme niveau : les ingredients de la premiere recette ont-ils eux-memes une recette
    if (l.length) { var sans = l[0].ing.map(x => x.replace(/\(\+\d+\)$/, '')).filter(x => !par[x]); if (sans.length) zbLog('RECETTE2 ' + t.item + ' ingredients sans recette (a trouver ou a acheter) : ' + sans.join(', ')) }
  }))
  zbLog('RECETTES FIN')
}
