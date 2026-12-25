// Atheria — « Une tombe, pas une quête » (chapitre 2).
// Revue du chapitre 2 (12/12) : la quête demandait de « marquer la tombe de Rayade près de la station », mais
//  - la station radio du Bénara est un lieu protégé : le panneau y était refusé (« Ici, on ne pose rien ») ;
//  - le tag pose_panneau se gagnait n'importe où, n'importe quand : un panneau posé dans sa base au chapitre 1
//    validait la tombe sans rien faire.
// Maintenant : le panneau ne compte que posé à la station, une fois la quête ouverte, et la protection du lieu laisse
// passer ce panneau-là (un seul par joueur : après, la quête est finie pour lui et son alliance).
var TOMBE = {
  quete: '64B1FD805D59CE63',
  centre: [-1049, 1206],
  rayon: 90,          // la station et ses abords (l'enceinte protégée fait 48 x 64)
  vu: {},             // pose acceptée à l'instant : la même pose est revue par un second script (protection)
  J: null
}

function atheriaTombeOuverte(p) {
  try {
    if (!TOMBE.J) TOMBE.J = {
      SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
      TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
      QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
    }
    var td = TOMBE.J.TD.get(p)
    if (!td) return false
    var q = TOMBE.J.SQF.INSTANCE.getQuest(TOMBE.J.QOB.parseCodeString(TOMBE.quete))
    return !!q && !td.isCompleted(q) && td.canStartTasks(q)
  } catch (e) { console.warn('[Atheria tombe] état de la quête : ' + e); return false }
}

function atheriaTombePanneau(id) {
  id = '' + id
  return id.endsWith('_sign') || id.includes('sign_post')
}

// vrai si ce bloc posé par ce joueur est le panneau de la tombe de Rayade
function atheriaTombePose(p, b) {
  try {
    if (!p || !p.isPlayer() || !atheriaTombePanneau(b.id)) return false
    if (('' + b.level.dimension) != 'minecraft:overworld') return false
    var dx = b.x - TOMBE.centre[0], dz = b.z - TOMBE.centre[1]
    if (dx * dx + dz * dz > TOMBE.rayon * TOMBE.rayon) return false
    var cle = p.username + ':' + b.x + ',' + b.y + ',' + b.z, now = Date.now()
    if (TOMBE.vu[cle] && now - TOMBE.vu[cle] < 3000) return true
    if (!atheriaTombeOuverte(p)) return false
    TOMBE.vu = {}
    TOMBE.vu[cle] = now
    return true
  } catch (e) { console.warn('[Atheria tombe] pose : ' + e); return false }
}

// la pose a compté : une ligne sobre, pas de blague (règle du script : jamais de punchline autour de Rayade)
function atheriaTombeFaite(p) {
  try {
    p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.wood.place master @s ~ ~ ~ 0.8 0.7')
    if (typeof atheriaHudAction === 'function') atheriaHudAction(p, 'minecraft:oak_sign', 'La tombe de Rayade est marquée.', 'ambre')
  } catch (e) { console.warn('[Atheria tombe] retour : ' + e) }
}
