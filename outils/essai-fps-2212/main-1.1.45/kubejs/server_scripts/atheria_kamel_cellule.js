// Atheria - « Sortir Kamel » (chapitre 2, voie PAF), cohérence relevée par Mika le 6/12 : « la clé pour ouvrir sa cellule
// était dans sa cellule ». Le récit (quête 5EE4) dit : la clé est dans le bureau de Kayssi, ou Eniy la vend 20 bons.
//  - Le coffre posé DANS la cellule (2358 67 -3062) ne donne plus la clé : elle en est retirée à l'ouverture.
//  - Le bureau de Kayssi (la moitié sud de la pièce, de l'autre côté des barreaux) : ses tonneaux (pas des Lootr, partagés)
//    contiennent la clé quand un joueur dont l'étape est ouverte, sans clé sur lui, en ouvre un.
//  - La clé sert à quelque chose : c'est elle qui ouvre la cellule. Kamel ne sort plus sur un simple « On y va » à travers
//    les barreaux ; sans clé il dit où la trouver ; avec, la porte s'ouvre, la clé reste dans la serrure (retirée) et
//    l'étape est faite. La tâche « clé » n'est donc plus remise toute seule (atheria_quetes_auto.js).
//  Tag tenu à jour : a_cle_cellule (le joueur a la clé sur lui ou dans un sac), lu par le dialogue de Kamel.
var KCEL = {
  quete: '5EE4AF7A9B368826',
  tache: '221C0AF33E98BBBD',
  objet: 'atheria:cle_cellule',
  coffreCellule: [2358, 67, -3062],
  bureau: [2356, -3057, 2365, -3051],   // x1 z1 x2 z2, y 66-68
  porte: [2361, 67, -3058],
  tag: 'a_cle_cellule'
}

// position du conteneur : coffre Lootr (une copie par joueur) ou conteneur ordinaire (les tonneaux du bureau)
function kcelPos(event) {
  try { var b = event.getInventory().getInfo().getInfoPos(); return [Number(b.getX()), Number(b.getY()), Number(b.getZ())] } catch (e) { }
  try { var k = event.getBlock(); if (k) return [Number(k.x), Number(k.y), Number(k.z)] } catch (e2) { }
  return null
}

PlayerEvents.chestOpened(event => {
  var p = event.player
  if (!p || p.isSpectator() || p.isCreative()) return
  var inv = event.getInventory(), b = kcelPos(event)
  if (!b) return
  var C = KCEL.coffreCellule
  if (b[0] == C[0] && b[1] == C[1] && b[2] == C[2]) {
    for (var i = 0; i < inv.getContainerSize(); i++) if (String(inv.getItem(i).id) === KCEL.objet) inv.removeItemNoUpdate(i)
    inv.setChanged()
    return
  }
  var z = KCEL.bureau
  if (b[0] < z[0] || b[0] > z[2] || b[2] < z[1] || b[2] > z[3] || b[1] < 65 || b[1] > 69) return
  if (pitieManque(p, [KCEL.quete, KCEL.tache, KCEL.objet]) <= 0) return
  for (var j = 0; j < inv.getContainerSize(); j++) if (String(inv.getItem(j).id) === KCEL.objet) return
  var slot = pitieLibre(inv)
  if (slot < 0) return
  inv.setItem(slot, Item.of(KCEL.objet))
  inv.setChanged()
  console.info('[Atheria Kamel] ' + p.username + ' : clé de cellule dans le bureau de Kayssi ' + b.join(' '))
})

// tag lu par le dialogue (toutes les 2 s, seulement pour ceux dont l'étape est ouverte)
PlayerEvents.tick(event => {
  var p = event.player
  if (p.tickCount % 40 != 23) return
  var a = p.tags.contains(KCEL.tag)
  if (!p.tags.contains('choix_ch1_paf') || p.tags.contains('q_ch2_kamel')) { if (a) p.tags.remove(KCEL.tag); return }
  var n = pitieCompte(p, KCEL.objet) > 0
  if (n && !a) p.tags.add(KCEL.tag)
  if (!n && a) p.tags.remove(KCEL.tag)
})

// la porte de la cellule s'ouvre 4 s (pour tous : un autre joueur qui passe la voit s'ouvrir et se refermer)
function kcelPorte(server, ouvrir) {
  var lv = server.overworld(), BP = Java.loadClass('net.minecraft.core.BlockPos'), Door = Java.loadClass('net.minecraft.world.level.block.DoorBlock')
  var v = Java.loadClass('java.lang.Boolean').valueOf(ouvrir)
  for (var dy = 0; dy < 2; dy++) {
    var pos = new BP(KCEL.porte[0], KCEL.porte[1] + dy, KCEL.porte[2]), st = lv.getBlockState(pos)
    if (st.hasProperty(Door.OPEN)) lv.setBlock(pos, st['setValue(net.minecraft.world.level.block.state.properties.Property,java.lang.Comparable)'](Door.OPEN, v), 10)
  }
  server.runCommandSilent('playsound minecraft:block.iron_door.' + (ouvrir ? 'open' : 'close') + ' block @a ' + KCEL.porte.join(' ') + ' 1 0.9')
}

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arguments } = event
  event.register(Commands.literal('atheria_kamel_cellule').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      var p = Arguments.PLAYER.getResult(ctx, 'joueur')
      if (p.tags.contains('q_ch2_kamel') || !p.tags.contains('choix_ch1_paf')) return 0
      var pris = false
      qautoSources(p).forEach(s => { if (!pris && String(s.pile.id) === KCEL.objet) { s.prendre(1); pris = true } })
      if (!pris) return 0
      var srv = p.server
      p.tags.add('q_ch2_kamel')
      p.tags.remove(KCEL.tag)
      srv.runCommandSilent('ftbquests change_progress ' + p.username + ' complete ' + KCEL.tache)
      srv.runCommandSilent('playsound minecraft:block.chain.place block ' + p.username + ' ' + KCEL.porte.join(' ') + ' 1 0.8')
      try { kcelPorte(srv, true); srv.scheduleInTicks(80, () => kcelPorte(srv, false)) } catch (e) { console.error('[Atheria Kamel] porte : ' + e) }
      console.info('[Atheria Kamel] ' + p.username + ' ouvre la cellule')
      return 1
    })))
})
