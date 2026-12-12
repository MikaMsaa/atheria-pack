// Atheria — Kamel mordu, au col après la station radio (chapitre 2, « Mordu » et « Un peu de temps »).
// Revue du chapitre 2 (12/12). Avant : Kamel disparaissait pour le joueur dès qu'il était « resté un peu avec lui »,
// alors que la quête suivante demande de lui donner une dose d'antifongique : impossible de la lui remettre.
// Maintenant il reste au col jusqu'à ce qu'il soit « parti » (tag kamel_parti, lu par atheria_pnj_masques.js et par la
// remise r_antifongique_kamel). Le script du récit dit : « Kamel a disparu avant le jour. »
//  - le joueur a parlé de lui à Zaida, au Refuge (q_ch2_zaid) : parti ;
//  - le jour suivant est fini depuis qu'on est resté auprès de lui (20 à 40 minutes de jeu, le temps de trouver une dose),
//    et le joueur s'est éloigné du col : parti ;
//  - l'antifongique est donné (« Un peu de temps » finie) et le joueur s'est éloigné du col : parti.
var KCOL = {
  centre: [-941.5, 1248.5],
  loin: 48,                      // au-delà, le joueur ne le voit plus s'effacer
  quete: '6D2175E423E205B2',
  J: null
}

function kcolDonne(p) {
  try {
    if (!KCOL.J) KCOL.J = {
      SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
      TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
      QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
    }
    var td = KCOL.J.TD.get(p), q = KCOL.J.SQF.INSTANCE.getQuest(KCOL.J.QOB.parseCodeString(KCOL.quete))
    return !!td && !!q && td.isCompleted(q)
  } catch (e) { return false }
}

function kcolTour(server) {
  server.players.forEach(p => {
    if (!p.tags.contains('q_ch2_morsure') || p.tags.contains('kamel_parti')) return
    if (p.tags.contains('q_ch2_zaid')) { p.addTag('kamel_parti'); return }
    var jour = Math.floor(Number(p.level.getDayTime()) / 24000), d = p.persistentData
    if (!d.contains('atheria_kamel_jour')) d.putInt('atheria_kamel_jour', jour)
    var dx = p.x - KCOL.centre[0], dz = p.z - KCOL.centre[1]
    if (('' + p.level.dimension) == 'minecraft:overworld' && dx * dx + dz * dz < KCOL.loin * KCOL.loin) return
    if (jour > d.getInt('atheria_kamel_jour') + 1 || kcolDonne(p)) p.addTag('kamel_parti')
  })
}

ServerEvents.tick(event => {
  if (event.server.tickCount % 100 != 43) return
  try { kcolTour(event.server) } catch (e) { console.error('[Atheria Kamel col] ' + e) }
})

// /atheria_avis <joueur> [objet] <texte> : une ligne d'avis à l'écran, pour les dialogues (op niveau 2). Si le texte
// commence par un identifiant d'objet (atheria:photo_famille), c'est l'icône de la ligne.
// Sert à Iwania quand le joueur n'a pas la photo sur lui : avant, le choix « Lui rendre la photo » ne faisait rien.
ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('atheria_avis').requires(s => s.hasPermission(2))
    .then(C.argument('joueur', A.PLAYER.create(event))
      .then(C.argument('texte', A.GREEDY_STRING.create(event)).executes(ctx => {
        try {
          var p = A.PLAYER.getResult(ctx, 'joueur')
          var texte = ('' + A.GREEDY_STRING.getResult(ctx, 'texte')).trim(), objet = 'minecraft:paper'
          var m = /^([a-z0-9_]+:[a-z0-9_\/]+) (.+)$/.exec(texte)
          if (m) { objet = m[1]; texte = m[2] }
          if (typeof atheriaHudAction === 'function') atheriaHudAction(p, objet, texte, 'ambre')
          else p.tell(texte)
          return 1
        } catch (e) { console.error('[Atheria avis] ' + e); return 0 }
      }))))
})
