// Atheria - chapitre 5 « Petite-Terre » (essai complet du 21/12, même méthode que les chapitres 1 à 4).
// Ce que l'essai a trouvé, et ce que ce script règle :
//  1. « La zone grise » (camp avancé près du campus) lisait les tags pose_lit, pose_coffre et pose_feu, déjà gagnés dès
//     le prologue (premier lit, premier coffre, premier feu, n'importe où) : l'étape se validait toute seule à son
//     ouverture. Elle lit maintenant q_ch5_camp_lit, q_ch5_camp_coffre et q_ch5_camp_feu, posés ici seulement quand le
//     lit, le coffre et le feu sont posés à moins de 200 blocs du campus Somaco, une fois la traversée faite.
//  2. « Le kwassa des Passeurs » se validait n'importe où, à la seconde où l'étape s'ouvrait, pour qui portait la
//     montre de Kamel (atheria:boucle posait kwassa_ok partout). Le récit dit « présenter la montre à un passeur caché
//     sur la côte » : le tag n'est plus posé qu'à la crique des contrebandiers, où vivent les Passeurs.
//     (La barge se retape au quai de Grande-Terre : QAUTO.lieux ; la pirogue se négocie avec Ichame : REMISES.groupes.)
//  3. Kayssi et l'émetteur du Bénara répondaient « c'est fait » même sans le journal de Pax ni les cassettes : leurs
//     répliques lançaient des commandes qui ne faisaient rien, puis le dialogue continuait comme si de rien n'était.
//     Les tags a_journal_pax et a_cassettes disent aux dialogues ce que le joueur porte (sacs à dos compris) et les
//     commandes /atheria_kayssi et /atheria_diffuser revérifient tout avant d'agir.
//  4. Chaque alliance relançait l'annonce « la vraie voix » à tout le serveur : elle ne part plus qu'une fois.
var CH5 = {
  // le campus Somaco (lot de la carte gelée) : le camp avancé compte à moins de 200 blocs de ses murs
  campus: [4144, -768, 4271, -641], campRayon: 200,
  camp: [['q_ch5_camp_lit', 'un lit'], ['q_ch5_camp_coffre', 'un coffre'], ['q_ch5_camp_feu', 'un feu de camp']],
  // la crique des contrebandiers (mêmes bornes que ses habitants, atheria_habitants_crique.js)
  crique: [3059, -159, 3135, -86],
  coffreGris: [4177, 72, -498],
  qTraversee: '7D7FA6D4F03CF70E', qKwassa: '23DE5676485339A9',
  cleDiffusion: 'atheria_salto_diffusee',
  J: null
}

// '' : fermée ; 'ouverte' ; 'finie'
function ch5Quete(p, hex) {
  try {
    if (!CH5.J) CH5.J = {
      SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
      TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
      QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
    }
    var td = CH5.J.TD.get(p), q = CH5.J.SQF.INSTANCE.getQuest(CH5.J.QOB.parseCodeString(hex))
    if (!td || !q) return ''
    return td.isCompleted(q) ? 'finie' : (td.canStartTasks(q) ? 'ouverte' : '')
  } catch (e) { return '' }
}

// distance d'un point au rectangle du campus (0 dedans)
function ch5DistanceCampus(x, z) {
  var c = CH5.campus, dx = Math.max(c[0] - x, 0, x - c[2]), dz = Math.max(c[1] - z, 0, z - c[3])
  return Math.sqrt(dx * dx + dz * dz)
}

// ce qui manque encore au camp avancé du joueur
function ch5CampManque(p) {
  return CH5.camp.filter(c => !p.tags.contains(c[0])).map(c => c[1])
}

// alliés en ligne du joueur (même alliance), lui exclu
function ch5Allies(p) {
  var a = typeof atheriaEquipeDe === 'function' ? atheriaEquipeDe(p) : null, r = []
  if (!a) return r
  p.server.players.forEach(q => {
    if (String(q.uuid) == String(p.uuid)) return
    var b = atheriaEquipeDe(q)
    if (b && b.id == a.id) r.push(q)
  })
  return r
}

// appelé par atheria_campagne.js quand un joueur pose un bloc (pose déjà acceptée par la protection des lieux)
function ch5Camp(p, id, bloc) {
  var i = (id.endsWith('_bed') || id.startsWith('comforts:')) ? 0 : (id.endsWith('chest') || id.endsWith('barrel')) ? 1 : id.endsWith('campfire') ? 2 : -1
  if (i < 0 || !p.tags.contains('traversee_ok') || p.tags.contains(CH5.camp[i][0])) return
  if (ch5DistanceCampus(bloc.x, bloc.z) > CH5.campRayon) return
  p.addTag(CH5.camp[i][0])
  var manque = ch5CampManque(p)
  atheriaHudAction(p, 'minecraft:campfire', 'Camp avancé : ' + (3 - manque.length) + ' / 3.' + (manque.length ? ' Il manque ' + manque.join(' et ') + '.' : ' Le camp tient.'), manque.length ? 'ambre' : 'vert')
}

// Le coffre de la zone grise (carte gelée) contient l'archive 30 ET un badge Somaco : « Accueil des nouveaux employés »
// se validait donc sans entrer dans le campus. Le script remet l'archive, une fois par joueur ; le badge reste au cou
// d'Idriss, sur le parking (atheria_zones_histoire.js). Une archive perdue se retrouve avec /objets_perdus.
BlockEvents.rightClicked('lootr:lootr_inventory', event => {
  var b = event.block, c = CH5.coffreGris
  if (b.x != c[0] || b.y != c[1] || b.z != c[2]) return
  var p = event.player
  if (p && String(event.hand) == 'MAIN_HAND') {
    if (p.tags.contains('atheria_archive_30_prise')) atheriaHudAction(p, 'atheria:archive_30', 'Le coffre est vide.', '')
    else {
      p.addTag('atheria_archive_30_prise')
      p.give('atheria:archive_30')
      atheriaHudAction(p, 'atheria:archive_30', 'Archive 30 : la dernière émission du campus.', 'ambre')
    }
  }
  event.cancel()
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 11 || server.players.isEmpty()) return
  server.players.forEach(p => {
    try {
      if (!p.tags.contains('acte_4') || p.isSpectator()) return
      // ce que le joueur porte, pour Kayssi et l'émetteur (les cassettes n'existent qu'une fois le coffre-fort ouvert)
      if (p.tags.contains('q_ch5_coffre')) {
        [['a_journal_pax', 'atheria:archive_33'], ['a_cassettes', 'atheria:cassette_salto']].forEach(a => {
          var porte = pitieCompte(p, a[1]) > 0
          if (porte != p.tags.contains(a[0])) { if (porte) p.addTag(a[0]); else p.removeTag(a[0]) }
        })
      }
      // le kwassa : à la crique des contrebandiers, les Passeurs reconnaissent la montre de Kamel
      var c = CH5.crique
      if (p.tags.contains('kwassa_ok') || p.x < c[0] || p.x > c[2] + 1 || p.z < c[1] || p.z > c[3] + 1) return
      if (String(p.level.dimension) != 'minecraft:overworld' || ch5Quete(p, CH5.qKwassa) != 'ouverte') return
      var montre = pitieCompte(p, 'atheria:montre_kamel') > 0
      if (montre || p.tags.contains('rep_passeurs_2')) {
        p.addTag('kwassa_ok')
        // essai du 25/12 : qui passe par son aura n'a pas la montre, la bannière parlait quand même de la montre
        atheriaHudBanniere(p, 'quete', 'La crique des contrebandiers', 'Le kwassa des Passeurs', (montre ? 'Le barreur reconnaît la montre de Kamel.' : 'Le barreur te reconnaît : les Passeurs savent ce que tu as fait pour eux.') + ' Il tire un kwassa sur le sable sans poser de question.')
        console.info('[Atheria chapitre 5] ' + p.username + ' obtient le kwassa à la crique')
      } else {
        var t = Date.now()
        if (t - p.persistentData.getLong('atheria_kwassa_refus') < 60000) return
        p.persistentData.putLong('atheria_kwassa_refus', t)
        atheriaHudAction(p, 'atheria:montre_kamel', 'Les Passeurs te regardent sans bouger. Sans la montre de Kamel, il faut 2 d\'aura chez eux.', 'ambre')
      }
    } catch (e) { console.error('[Atheria chapitre 5] ' + e) }
  })
})

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, Arg = event.arguments
  // Kayssi (brigadiere_kayssi.json) : montrer le journal de Pax, ou lui rendre les cassettes
  var kayssi = (quoi) => Commands.literal(quoi).then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
    var p = Arg.PLAYER.getResult(ctx, 'joueur')
    if (p.tags.contains('q_ch5_kayssi') || !p.tags.contains('q_kayssi_bandes')) return 0
    // essai du 25/12 : 2 alliés qui répondent dans la même seconde, l'un le journal, l'autre les cassettes. Les tags ne se
    // partagent que toutes les 2 s : les 2 réponses passaient (cassettes prises, aura gagnée, puis choix annulé). La première
    // décide ; la réplique de Kayssi lit kayssi_alliee ou cassettes_rendues pour dire ce qui s'est vraiment passé.
    var allies = ch5Allies(p)
    if (allies.some(q => q.tags.contains('q_ch5_kayssi'))) return 0
    if (quoi == 'journal') {
      if (pitieCompte(p, 'atheria:archive_33') < 1) return 0
      p.addTag('kayssi_alliee')
      atheriaHudBanniere(p, 'quete', 'Brigadière Kayssi', 'Elle a lu le journal de Pax', 'Kayssi change de camp : au CHM, elle se battra contre Pax.')
    } else {
      // inventaire puis sacs à dos, comme la remise automatique
      var pris = 0
      qautoSources(p).forEach(s => { if (!pris && !s.pile.isEmpty() && String(s.pile.id) == 'atheria:cassette_salto') { s.prendre(1); pris = 1 } })
      if (!pris) return 0
      p.addTag('cassettes_rendues')
      p.removeTag('a_cassettes')
      // les copies des alliés partent avec (coffre-fort ouvert par 2 alliés au même instant)
      allies.forEach(q => { p.server.runCommandSilent('clear ' + q.username + ' atheria:cassette_salto'); q.removeTag('a_cassettes') })
      p.server.runCommandSilent('scoreboard players add ' + p.username + ' aura_paf 2')
      p.server.runCommandSilent('scoreboard players add #pax_puissance atheria 1')
      atheriaHudBanniere(p, 'quete', 'Brigadière Kayssi', 'Les cassettes sont à la PAF', '+ 2 d\'aura PAF. Tu n\'as plus la voix de Salto, et Pax sera plus fort au CHM.')
    }
    p.addTag('q_ch5_kayssi')
    allies.forEach(q => atheriaEquipeDire(q, p.username + ' a décidé pour l\'alliance : ' + EQUIPE.noms[quoi == 'journal' ? 'kayssi_alliee' : 'cassettes_rendues'] + '.'))
    console.info('[Atheria chapitre 5] ' + p.username + ' : Kayssi, ' + quoi)
    return 1
  }))
  event.register(Commands.literal('atheria_kayssi').requires(s => s.hasPermission(2)).then(kayssi('journal')).then(kayssi('cassettes')))
  // l'émetteur du Bénara (emetteur_du_benara.json) : la vraie bande part sur toute l'île, une seule fois pour le serveur
  event.register(Commands.literal('atheria_diffuser').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), server = p.server
      if (!p.tags.contains('acte_4') || p.tags.contains('salto_diffusee_joueur') || p.tags.contains('cassettes_rendues') || pitieCompte(p, 'atheria:cassette_salto') < 1) return 0
      p.addTag('salto_diffusee_joueur')
      server.runCommandSilent('scoreboard players set #salto atheria 1')
      if (server.persistentData.getBoolean(CH5.cleDiffusion)) {
        atheriaHudBanniere(p, 'quete', 'Émetteur du Bénara', '104.0 MHz', 'La vraie bande tourne déjà sur toute l\'île. Tu la relances : la voix de Salto ne s\'arrêtera plus.')
      } else {
        server.persistentData.putBoolean(CH5.cleDiffusion, true)
        atheriaHudBanniereTous(server, 'signal', '104.0 MHz', 'La boucle s\'interrompt', '« À ceux qui écoutent encore : la voix vous a fait venir ici. Sur Hajar, elle a pas menti. Mais on vous a menti sur ce qu\'on voulait lui faire. Voilà la vraie bande. »')
        server.runCommandSilent('tellraw @a ["",{"text":"[104.0 MHz] ","color":"dark_red"},{"text":"« Si vous m\'entendez, c\'est que j\'ai pas pu la sortir moi-même. Elle s\'appelle Hajar. La tuez pas pour avoir le champignon. Laissez-la vivre. »","color":"gray","italic":true}]')
        server.runCommandSilent('execute as @a at @s run playsound minecraft:block.beacon.activate master @s ~ ~ ~ 1 0.6')
      }
      console.info('[Atheria chapitre 5] ' + p.username + ' diffuse la bande de Salto')
      return 1
    })))
})
