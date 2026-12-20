// Atheria - lieux de l'histoire (Mika 2/12 : « vérifier si les quêtes présentes in-game sont bien concordantes »).
// Cinq étapes demandent d'« atteindre » un lieu par une tâche FTB de type structure (station Total, station radio, tour,
// mine, bunker). Or les lieux de l'histoire posés sur la carte gelée (lots 7, 11, 19, 20 et 21 de la carte finale) sont
// construits à la main : le jeu ne les reconnaît pas comme des structures, et le joueur que l'objectif du HUD envoie à la
// station Total de la RN1 n'y validait rien (relevé des structures de la carte gelée 40107, 2/12).
// Ici, entrer dans le lot de l'histoire valide la tâche, comme une structure générée ailleurs sur l'île la valide déjà.
// Seulement quand la quête est ouverte pour l'alliance du joueur (jamais en avance), une seule fois.

var LIEUX = {
  periode: 40,
  // [code de la tâche, x1, y1, z1, x2, y2, z2, nom]
  zones: [
    ['7E6A92B0E930C82A', 2768, 55, -576, 2815, 90, -529, 'station Total de la RN1'],
    ['6A91E4C2C4CF261A', -1072, 100, 1184, -1025, 140, 1231, 'station radio du Bénara'],
    ['742E6B567C39CEBE', -2064, 160, 1296, -2017, 320, 1343, 'tour Structory du relais'],
    // essai du chapitre 3 (20/12) : le lot 20 n'a jamais été construit (sol nu), le fusible est dans la mine 300 blocs
    // plus au sud. La zone suit cette mine-là (galeries relevées sur la carte gelée, sous la surface).
    ['56458C01695EE994', -1091, -29, 2778, -948, 60, 2918, 'mine du relais'],
    ['5187751F1A618264', -3744, 20, 1024, -3681, 100, 1087, 'bunker du relais']
  ],
  taches: null,
  fichier: null,
  J: null
}

function lieuxTaches() {
  if (!LIEUX.J) LIEUX.J = {
    SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  var f = LIEUX.J.SQF.INSTANCE
  if (!f) return null
  // les identifiants FTB sont des entiers 64 bits : on les compare sous leur forme hexadécimale, jamais en nombre
  if (LIEUX.fichier !== f || !LIEUX.taches) {
    var voulues = {}, t = {}
    LIEUX.zones.forEach(z => { voulues[z[0]] = true })
    f.forAllQuests(q => q.getTasksAsList().forEach(k => {
      var code = String(LIEUX.J.QOB.getCodeString(k))
      if (voulues[code]) t[code] = k
    }))
    LIEUX.taches = t
    LIEUX.fichier = f
  }
  return LIEUX.taches
}

function lieuxTour(server) {
  var taches = null
  server.players.forEach(p => {
    if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') return
    var x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z)
    var zone = LIEUX.zones.filter(a => x >= a[1] && x <= a[4] && y >= a[2] && y <= a[5] && z >= a[3] && z <= a[6])[0]
    if (!zone) return
    if (!taches) taches = lieuxTaches()
    var k = taches && taches[zone[0]]
    if (!k) return
    var td = LIEUX.J.TD.get(p)
    if (!td || td.isCompleted(k) || !td.canStartTasks(k.getQuest())) return
    td.setProgress(k, k.getMaxProgress())
    console.info('[LIEUX] ' + p.username + ' a atteint la ' + zone[7] + ' : tâche ' + zone[0] + ' validée')
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % LIEUX.periode != 23 || server.players.isEmpty()) return
  try { lieuxTour(server) } catch (e) { console.error('[LIEUX] ' + e) }
})
