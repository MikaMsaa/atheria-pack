// Atheria - arrivée d'un nouveau survivant (Mika 2/12), avec le mod atheria_accueil :
//  - à la fin du zoom d'intro : réveil dans la case 0, puis le chien du hameau (visible par ce joueur seul)
//    le mène à Bakoutoubo, puis à la porte du district de Longoni. Là, le joueur choisit (Mika 18/12, mod 1.0.13) :
//    le garder (il devient un vrai chien que tout le monde voit, avec un nom, une race et un collier choisis sur sa
//    fiche) ou le laisser repartir (il s'éloigne et disparaît dès que le joueur ne le voit plus) ;
//  - au checkpoint de la PAF (tag q_ch1_checkpoint, près du brigadier Rayek) : photo d'identité et carte de survivant ;
//  - la mention « Droits CAF » de la carte suit la quête « Dossier CAF ».
// atheria_intro_video.js appelle atheriaAccueilReveil(p) quand la partie en direct de l'intro démarre.
var ACCUEIL = {
  zoomTicks: 112,                       // intro.json : zoom de 6 s, fondu au noir de 5,2 à 6 s -> les paupières (noires) prennent le relais à 5,6 s, sans image entre les deux (Mika 3/12)
  prologue: '522B8EA208476ED8',         // chapitre FTB Quests « Prologue »
  caf: '2ED5CAB404CB326D',              // quête « Dossier CAF »
  rayek: [2479.5, 66, -2953.5],         // atheria_pnj_quete.js
  rayon: 24,
  porte: [2410, 66, -2760],             // porte de la case 0 (même relevé que atheria_ouverture.js, cabane 1)
  porteTicks: 90,                       // les paupières s'ouvrent à 110 ticks : la porte grince juste avant
  J: null,
  photo: {}
}

function atheriaAccueilReveil(p, ticks) {
  var nom = p.username
  // ticks : délai avant le réveil (par défaut la durée d'un zoom d'arrivée ; 5/12 : l'intro n'a plus de zoom)
  var t0 = ticks == null ? ACCUEIL.zoomTicks : ticks
  p.server.scheduleInTicks(t0, () => {
    if (p.server.playerList.getPlayerByName(nom)) p.server.runCommandSilent('atheria_accueil reveil ' + nom)
  })
  // Revue du prologue (11/12) : le plan du réveil se tournait vers une porte fermée, le chien derrière, invisible.
  // Comme à l'ouverture du jour 1 (atheria_ouverture.js), la porte de la case 0 s'ouvre pendant que les yeux
  // s'ouvrent : le chien apparaît dans l'encadrement, et la sortie est évidente pour qui n'a jamais joué.
  p.server.scheduleInTicks(t0 + ACCUEIL.porteTicks, () => {
    if (p.server.playerList.getPlayerByName(nom)) accueilPorte(p.server, true)
  })
}

// Ouvre (ou ferme) la porte de la case 0 : les deux moitiés, avec le grincement
function accueilPorte(server, ouverte) {
  try {
    var BlockPos = Java.loadClass('net.minecraft.core.BlockPos'), DoorBlock = Java.loadClass('net.minecraft.world.level.block.DoorBlock')
    var c = ACCUEIL.porte, lvl = server.overworld(), pos = new BlockPos(c[0], c[1], c[2]), st = lvl.getBlockState(pos)
    if (st.getBlock() instanceof DoorBlock) st.getBlock().setOpen(null, lvl, st, pos, ouverte)
  } catch (e) { console.warn('[Atheria accueil] porte de la case 0 : ' + e) }
}

function accueilJ() {
  if (!ACCUEIL.J) ACCUEIL.J = {
    SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return ACCUEIL.J
}

function accueilFini(p, code) {
  try {
    var J = accueilJ(), o = J.SQF.INSTANCE.get(J.QOB.parseCodeString(code))
    return o != null && J.TD.get(p).isCompleted(o)
  } catch (e) { return false }
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40) return
  var lent = server.tickCount % 200 == 0
  server.players.forEach(p => accueilJoueur(p, lent))
})

function accueilJoueur(p, lent) {
  var d = p.persistentData
  // l'état du chien est écrit par le mod dans ses propres données (forgePersistentData). Lu dans celles des scripts,
  // il valait toujours 0 et la question n'était jamais reposée (vu avec le vrai jeu le 24/12)
  var etat = p.forgePersistentData.getInt('atheria_accueil_chien')
  // prologue fini sans avoir décidé pour le chien : la question (le garder ou non) lui est reposée une fois
  if (etat >= 1 && etat <= 3 && !d.getBoolean('atheria_accueil_fin') && lent && accueilFini(p, ACCUEIL.prologue)) {
    d.putBoolean('atheria_accueil_fin', true)
    p.server.runCommandSilent('atheria_accueil chien fin ' + p.username)
  }
  // carte de survivant : la note du script, ou celle que le mod pose en remettant la carte (commande du mod comprise)
  var carte = d.getBoolean('atheria_accueil_carte') || p.forgePersistentData.getBoolean('atheria_accueil_carte')
  // mention CAF
  if (carte && !p.tags.contains('atheria_mention_caf') && lent && accueilFini(p, ACCUEIL.caf)) {
    p.addTag('atheria_mention_caf')
  }
  // photo au checkpoint : une seule fois, près de Rayek (y compris pour ceux passés avant cette mise à jour)
  // (pas pendant la scène du scanner de Rayek : la photo attend que la caméra soit revenue)
  var enScene = false
  try { enScene = typeof atheriaCineProtege == 'function' && atheriaCineProtege(p) } catch (x) {}
  // ni pendant qu'il attend son tour au scanner (à plusieurs, un scan à la fois : atheria_pnj_vie.js)
  try { if (!enScene && typeof vieScanEnAttente == 'function' && vieScanEnAttente(p.username)) enScene = true } catch (x) {}
  if (!enScene && !carte && p.tags.contains('q_ch1_checkpoint') && !ACCUEIL.photo[p.username]) {
    var r = ACCUEIL.rayek, dx = p.x - r[0], dz = p.z - r[2]
    if (dx * dx + dz * dz < ACCUEIL.rayon * ACCUEIL.rayon) {
      var nom = p.username
      ACCUEIL.photo[nom] = true
      // le temps de lire la réplique « Scanner, fiche, tampon » du brigadier
      p.server.scheduleInTicks(70, () => {
        delete ACCUEIL.photo[nom]
        var q = p.server.playerList.getPlayerByName(nom)
        var attend = false
        try { attend = typeof vieScanEnAttente == 'function' && vieScanEnAttente(nom) } catch (x) {}
        if (q && !attend && !q.persistentData.getBoolean('atheria_accueil_carte') && !q.forgePersistentData.getBoolean('atheria_accueil_carte')) {
          q.persistentData.putBoolean('atheria_accueil_carte', true)
          p.server.runCommandSilent('atheria_accueil photo ' + nom)
        }
      })
    }
  }
}

// Ce que le mod atheria_accueil note sur le joueur (état du chien, endroit où il attend assis, numéro de dossier, jour
// d'arrivée, carte remise) ne le suit pas quand il meurt : à la réapparition le jeu ne recopie que le tiroir
// « PlayerPersisted » des données d'un joueur. Mort avant d'avoir choisi de garder son chien, un nouveau joueur le
// perdait pour de bon, et la question avec (24/12). On recopie donc ces notes sur le joueur qui réapparaît.
// shortcut: fait ici faute de le faire dans le mod ; à retirer quand le mod les recopiera lui-même (PlayerEvent.Clone).
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerEvent$Clone', event => {
  // jamais d'erreur qui sorte d'ici : elle remonterait dans la réapparition du joueur
  try {
    var avant = event.getOriginal().forgePersistentData, apres = event.getEntity().forgePersistentData
    avant.getAllKeys().forEach(k => { if (('' + k).indexOf('atheria_accueil_') == 0 && !apres.contains(k)) apres.put(k, avant.get(k).copy()) })
  } catch (e) { console.warn('[Atheria accueil] notes du mod à la réapparition : ' + e) }
})
