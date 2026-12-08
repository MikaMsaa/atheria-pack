// Atheria - remises en main propre (relecture de cohérence du prologue au chapitre 2, Mika 6/12 : « fais très attention
// à ça ... ça doit être parfait »). Certaines étapes disent « livre à Kamel », « donne la clé à Kayssi », « préviens
// Kamel » : depuis la remise automatique (atheria_quetes_auto.js), la caisse de médicaments partait dès qu'on la
// ramassait dans l'entrepôt, sans revoir Kamel, et les deux choix du chapitre 1 se cochaient dans le livre, loin de tout.
// Ici, c'est le PNJ qui reçoit : un tag dit au dialogue que la remise est possible (étape ouverte, objet sur soi ou dans
// un sac, choix pas encore fait) et la réplique lance /atheria_remise, qui revérifie tout, prend l'objet et valide la
// tâche. Les tâches concernées ne se remettent plus seules (QAUTO.choix).
// [tag lu par le dialogue, quête, tâche, objet ou null, tags qui ferment la remise]
var REMISES = {
  liste: [
    ['r_caisse_kamel', '14946FF15EA452ED', '31F9C96D127AC985', 'atheria:caisse_medocs', []],
    ['r_cle_kayssi', '75904C602107C24C', '0EC6', 'atheria:cle_galeries', ['choix_ch1_paf', 'choix_ch1_passeurs']],
    ['r_prevenir_kamel', '241F0E35768EBFE6', '733D21DB13693196', null, ['choix_ch1_paf', 'choix_ch1_passeurs']]
  ],
  // achats chez un PNJ que le récit impose : [tag lu par le dialogue, quête, tâche, objet] ; tag tant que l'étape attend
  // l'objet et que le joueur ne l'a pas. La copie de la cassette « version Eniy » (archive 6) s'achète 10 bons chez Eniy :
  // elle traînait gratuitement dans un coffre de son stand.
  achats: [
    ['r_archive6_eniy', '268A32CB5BC72FD1', '1845AEABEFFAC34D', 'atheria:archive_06']
  ],
  // objets retirés d'un coffre précis à l'ouverture : [x, y, z, objet]
  retraits: [
    [2522, 64, -3115, 'atheria:archive_06'],
    [2556, 70, -3067, 'atheria:archive_02']   // la liste vient du panneau des exécutions (atheria_panneau_executions.js)
  ],
  J: null
}

function remisesJ() {
  if (!REMISES.J) REMISES.J = {
    F: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    P: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return REMISES.J
}

// identifiant complet de la tâche (la liste peut donner un début, résolu une fois dans la quête)
function remiseTache(r) {
  var J = remisesJ(), f = J.F.INSTANCE
  if (r[2].length == 16) return f.getTask(J.P.parseCodeString(r[2]))
  var q = f.getQuest(J.P.parseCodeString(r[1])), t = null
  if (q) q.getTasks().forEach(x => { if (String(x.getCodeString()).indexOf(r[2]) == 0) t = x })
  if (t) r[2] = String(t.getCodeString())
  return t
}

function remisePossible(p, r) {
  for (var i = 0; i < r[4].length; i++) if (p.tags.contains(r[4][i])) return false
  var t = remiseTache(r)
  if (!t) return false
  var td = remisesJ().TD.get(p)
  if (!td || !td.canStartTasks(t.getQuest()) || td.isCompleted(t)) return false
  return !r[3] || pitieCompte(p, r[3]) > 0
}

PlayerEvents.tick(event => {
  var p = event.player
  if (p.tickCount % 40 != 31) return
  REMISES.liste.forEach(r => {
    var ok = false
    try { ok = remisePossible(p, r) } catch (e) { }
    var a = p.tags.contains(r[0])
    if (ok && !a) p.tags.add(r[0])
    if (!ok && a) p.tags.remove(r[0])
  })
  REMISES.achats.forEach(r => {
    var ok = false
    try { ok = remisePossible(p, [r[0], r[1], r[2], null, []]) && pitieCompte(p, r[3]) == 0 } catch (e) { }
    var a = p.tags.contains(r[0])
    if (ok && !a) p.tags.add(r[0])
    if (!ok && a) p.tags.remove(r[0])
  })
})

PlayerEvents.chestOpened(event => {
  var b = null
  try { var i = event.getInventory().getInfo().getInfoPos(); b = [Number(i.getX()), Number(i.getY()), Number(i.getZ())] } catch (e) { }
  if (!b) return
  REMISES.retraits.forEach(r => {
    if (b[0] != r[0] || b[1] != r[1] || b[2] != r[2]) return
    var inv = event.getInventory()
    for (var k = 0; k < inv.getContainerSize(); k++) if (String(inv.getItem(k).id) === r[3]) inv.removeItemNoUpdate(k)
    inv.setChanged()
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arguments } = event
  var racine = Commands.literal('atheria_remise').requires(s => s.hasPermission(2))
  REMISES.liste.forEach(r => {
    racine.then(Commands.literal(r[0]).then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      var p = Arguments.PLAYER.getResult(ctx, 'joueur')
      if (!remisePossible(p, r)) return 0
      if (r[3]) {
        var pris = false
        qautoSources(p).forEach(s => { if (!pris && String(s.pile.id) === r[3]) { s.prendre(1); pris = true } })
        if (!pris) return 0
      }
      p.tags.remove(r[0])
      p.server.runCommandSilent('ftbquests change_progress ' + p.username + ' complete ' + r[2])
      console.info('[Atheria remise] ' + p.username + ' : ' + r[0])
      return 1
    })))
  })
  event.register(racine)
})
