// Atheria - chapitre 4 « Sous la ville » : ce que l'essai complet du 21/12 a dû ajouter pour que le chapitre se joue
// comme le récit le décrit (lore-quetes/Atheria_Script_Final.md, chapitre 4).
//
// 1. LES PLAQUES DE STATION (« Ne réveille personne »). Avant : une plaque par coffre Lootr (copie par joueur, jamais
//    regarnie). Un infecté tué les faisait « tomber en poussière » (atheria_campagne.js), mais les coffres restaient
//    vides : la quête ne pouvait plus se finir. Et une fois l'étape ouverte, chaque plaque partait dans la quête dès
//    qu'on la ramassait, donc tuer ensuite ne coûtait rien. Maintenant c'est ce script qui donne la plaque de chaque
//    station (le coffre ne s'ouvre plus), il sait lesquelles le joueur a prises, et tout repart de zéro quand il tue un
//    infecté. Les 3 plaques ne partent dans la quête qu'ensemble (atheria_quetes_auto.js, QAUTO.matieres).
// 2. LE NID DES VEILLEURS. L'épreuve du souffle demande 30 s « dans un Nid », sans masque. La grotte couverte de
//    biomasse au bout du quai du camp (à l'ouest de la rame de Hajar) est bien sur la carte gelée, mais son air était
//    normal : l'air toxique le plus proche était à Mamoudzou, à 1,5 km. L'air y est maintenant toxique (atheria_air.js).
// 3. LA DÉCOCTION DU FOUNDI. Le récit la dit « vendue 10 bons » : personne ne la vendait. /atheria_decoction <joueur>
//    (lancée par le dialogue du Foundi) la vend 10 bons.
// 4. LA SORTIE DE HAJAR. Une fois le choix fait auprès d'elle (hajar.json + atheria_remises_pnj.js), /atheria_hajar_sortie
//    joue la fin de scène : tirs au loin, éboulement, bandeau. Hajar s'efface ensuite pour l'alliance (atheria_pnj_masques.js).

var CH4 = {
  plaques: {
    quete: '3A9B2F03982A532A',
    cle: 'atheria_plaques',   // bit i = plaque de la station i déjà prise depuis le dernier infecté tué
    objet: 'atheria:plaque_station',
    // coffres de la carte gelée (relevé du 1/12) : [x, y, z, nom]
    stations: [[2580, 57, -2010, 'Majicavo'], [2517, 56, -3004, 'Bancoul'], [2133, 54, -2768, 'la station des veilleurs']]
  },
  // la grotte à biomasse à l'ouest du quai : [x1, y1, z1, x2, y2, z2]
  nid: [2000, 45, -2782, 2076, 63, -2722],
  decoction: 10,
  J: null
}

function atheriaNidAir(joueur) {
  var n = CH4.nid
  return joueur.x >= n[0] && joueur.x <= n[3] + 1 && joueur.y >= n[1] && joueur.y <= n[4] + 1 && joueur.z >= n[2] && joueur.z <= n[5] + 1
}

function ch4QueteFinie(p, hex) {
  try {
    if (!CH4.J) CH4.J = {
      SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
      TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
      QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
    }
    var td = CH4.J.TD.get(p), q = CH4.J.SQF.INSTANCE.getQuest(CH4.J.QOB.parseCodeString(hex))
    return !!td && !!q && td.isCompleted(q)
  } catch (e) { return false }
}

// plaques portées : inventaire et sacs à dos (comme la remise automatique)
function plaquesPortees(p) {
  return typeof pitieCompte === 'function' ? pitieCompte(p, CH4.plaques.objet) : atheriaCompter(p, CH4.plaques.objet)
}

// un infecté tué : toutes les plaques portées tombent en poussière (sacs compris) et les 3 stations redonnent la leur.
// Renvoie le nombre de plaques perdues. Appelé par atheria_campagne.js.
function plaquesTomber(p) {
  var n = 0
  p.persistentData.remove(CH4.plaques.cle)
  if (typeof qautoSources === 'function') qautoSources(p).forEach(s => {
    if (String(s.pile.id) !== CH4.plaques.objet) return
    var c = Number(s.pile.getCount()); s.prendre(c); n += c
  })
  else n = atheriaRetirer(p, CH4.plaques.objet, 9999)
  return n
}

function plaquesBits(v) { var n = 0; for (var i = 0; i < 3; i++) if (v & (1 << i)) n++; return n }

BlockEvents.rightClicked('lootr:lootr_inventory', event => {
  var b = event.block, P = CH4.plaques, i = -1
  P.stations.forEach((s, k) => { if (s[0] == b.x && s[1] == b.y && s[2] == b.z) i = k })
  if (i < 0) return
  var p = event.player
  if (!p || String(event.hand) != 'MAIN_HAND') { event.cancel(); return }
  if (ch4QueteFinie(p, P.quete)) {
    atheriaHudAction(p, P.objet, 'Le crochet est vide : les 3 plaques sont déjà validées.', '')
  } else {
    var d = p.persistentData, bits = d.getInt(P.cle), portees = plaquesPortees(p)
    // une plaque manque (perdue en mourant, donnée, rangée dans un coffre) : le compte repart de cette station
    var reparti = portees < plaquesBits(bits)
    if (reparti) { plaquesTomber(p); bits = 0; portees = 0 }
    if (bits & (1 << i)) {
      atheriaHudAction(p, P.objet, 'Tu as déjà la plaque de cette station. Il en faut 3 : une par station.', 'ambre')
    } else {
      d.putInt(P.cle, bits | (1 << i))
      p.give(P.objet)
      p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.chain.break player @s ~ ~ ~ 0.7 0.8')
      var n = portees + 1
      atheriaHudAction(p, P.objet, (reparti ? 'Il te manquait une plaque : le compte repart d\'ici. ' : '') + 'Plaque de ' + P.stations[i][3] + ' : ' + n + ' / 3.' + (n < 3 && !reparti ? ' Ne tue aucun infecté avant d\'avoir les 3.' : ''), reparti ? 'ambre' : 'vert', n / 3)
      console.info('[Atheria chapitre 4] ' + p.username + ' : plaque de ' + P.stations[i][3] + ' (' + n + ' / 3)')
    }
  }
  event.cancel()
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, Arg = event.arguments
  // la décoction du Foundi, 10 bons (dialogue le_foundi_flat.json)
  event.register(Commands.literal('atheria_decoction').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), a = atheriaCompter(p, 'atheria:bon_caf')
      if (a < CH4.decoction) { atheriaHudAction(p, 'atheria:bon_caf', 'Il te manque ' + (CH4.decoction - a) + ' bons. Le Foundi referme le bocal.', 'rouge'); return 0 }
      if (atheriaRetirer(p, 'atheria:bon_caf', CH4.decoction) !== CH4.decoction) return 0
      p.give('atheria:decoction_fundi')
      atheriaHudBanniere(p, 'quete', 'Le Foundi Flat', 'Décoction du Foundi, - ' + CH4.decoction + ' bons', 'Bois-la à l\'entrée du Nid, au bout du quai. Elle tient 45 secondes.')
      return 1
    })))
  // fin de scène du choix : la PAF descend, les tirs réveillent les galeries, Hajar disparaît dans le vacarme
  event.register(Commands.literal('atheria_hajar_sortie').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), s = p.server
      // Essai à plusieurs (25/12) : l'allié debout dans la rame voyait Hajar s'effacer sans un bruit. Les alliés présents
      // (48 blocs) vivent la même fin de scène que celui qui a choisi.
      var temoins = [p.username], a = typeof atheriaEquipeDe === 'function' ? atheriaEquipeDe(p) : null
      if (a) s.players.forEach(q => {
        if (String(q.uuid) == String(p.uuid) || String(q.level.dimension) != String(p.level.dimension) || q.distanceToSqr(p) > 48 * 48) return
        var b = atheriaEquipeDe(q)
        if (b && b.id == a.id) temoins.push(q.username)
      })
      temoins.forEach(n => {
        var son = (quand, id, vol, ton) => s.scheduleInTicks(quand, () => s.runCommandSilent('execute as ' + n + ' at @s run playsound ' + id + ' master @s ^ ^ ^12 ' + vol + ' ' + ton))
        son(10, 'minecraft:entity.firework_rocket.blast', 0.9, 0.6)
        son(16, 'minecraft:entity.firework_rocket.blast', 0.8, 0.7)
        son(30, 'minecraft:entity.firework_rocket.large_blast', 1, 0.5)
        son(50, 'minecraft:entity.generic.explode', 0.9, 0.5)
        son(58, 'minecraft:block.gravel.break', 1, 0.5)
        son(70, 'minecraft:entity.zombie.ambient', 0.8, 0.6)
        s.scheduleInTicks(60, () => {
          var q = s.getPlayerList().getPlayerByName(n)
          if (q) atheriaHudBanniere(q, 'danger', 'Les galeries', 'La PAF descend', 'Les tirs réveillent tout ce qui dormait. Une voûte cède. Quand la poussière retombe, Hajar a disparu.')
        })
      })
      return 1
    })))
})
