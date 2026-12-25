// Atheria - bilan de session (audit « impressionner », 6/12 : le joueur ne voyait pas sa progression d'un coup d'œil).
// À la connexion, on photographie ses statistiques ; à la déconnexion, on garde le bilan de la sortie. À la connexion
// suivante, une bannière le résume une fois (« Ta dernière sortie : 1 h 40, 37 infectés, 2,1 km, 45 bons »).
// /bilan montre la sortie en cours à tout moment. Rien ne s'affiche pour une sortie de moins de 5 minutes.
var BILAN = {
  minSec: 300,
  delaiTicks: 900,   // 45 s après la connexion : après l'arrivée, la vidéo et les messages d'accueil
  Stats: Java.loadClass('net.minecraft.stats.Stats')
}

function atheriaBilanStat(p, cle) {
  try { return p.getStats().getValue(BILAN.Stats.CUSTOM.get(BILAN.Stats[cle])) } catch (e) { return 0 }
}

function atheriaBilanReleve(p) {
  return {
    t: Date.now(),
    morts: atheriaBilanStat(p, 'DEATHS'),
    cm: atheriaBilanStat(p, 'WALK_ONE_CM') + atheriaBilanStat(p, 'SPRINT_ONE_CM') + atheriaBilanStat(p, 'SWIM_ONE_CM') + atheriaBilanStat(p, 'CROUCH_ONE_CM')
  }
}

// bilan depuis la connexion, ou null si la photo de départ manque
function atheriaBilanCalcul(p) {
  var brut = String(p.persistentData.getString('atheria_bilan_debut') || '')
  if (!brut) return null
  var d = JSON.parse(brut), r = atheriaBilanReleve(p)
  return {
    sec: Math.max(0, Math.round((r.t - d.t) / 1000)),
    tues: p.persistentData.getInt('atheria_bilan_tues'),
    morts: Math.max(0, r.morts - d.morts),
    km: Math.max(0, (r.cm - d.cm) / 100000),
    bons: p.persistentData.getInt('atheria_bilan_bons')
  }
}

function atheriaBilanTexte(b) {
  var h = Math.floor(b.sec / 3600), m = Math.floor((b.sec % 3600) / 60)
  var morceaux = [(h > 0 ? h + ' h ' + (m < 10 ? '0' : '') + m : m + ' min')]
  morceaux.push(b.tues + (b.tues > 1 ? ' infectés abattus' : ' infecté abattu'))
  morceaux.push(String(Math.round(b.km * 10) / 10).replace('.', ',') + ' km parcourus')
  if (b.bons > 0) morceaux.push(b.bons + ' bons gagnés')
  if (b.morts > 0) morceaux.push(b.morts + (b.morts > 1 ? ' morts' : ' mort'))
  return morceaux.join(' · ')
}

PlayerEvents.loggedIn(event => {
  var p = event.player
  try {
    p.persistentData.putString('atheria_bilan_debut', JSON.stringify(atheriaBilanReleve(p)))
    p.persistentData.putInt('atheria_bilan_bons', 0)
    p.persistentData.putInt('atheria_bilan_tues', 0)
    var dernier = String(p.persistentData.getString('atheria_bilan_dernier') || '')
    if (!dernier) return
    p.persistentData.remove('atheria_bilan_dernier')
    var nom = String(p.username)
    event.server.scheduleInTicks(BILAN.delaiTicks, () => {
      var q = event.server.getPlayerList().getPlayerByName(nom)
      if (q) atheriaHudBanniere(q, 'fin', 'Bon retour', 'Ta dernière sortie', dernier)
    })
  } catch (e) {
    console.error('[Atheria bilan] connexion : ' + e)
  }
})

PlayerEvents.loggedOut(event => {
  var p = event.player
  try {
    var b = atheriaBilanCalcul(p)
    if (b && b.sec >= BILAN.minSec) p.persistentData.putString('atheria_bilan_dernier', atheriaBilanTexte(b))
  } catch (e) {
    console.error('[Atheria bilan] déconnexion : ' + e)
  }
})

// infectés abattus (monstres seulement : les animaux ne comptent pas)
EntityEvents.death(event => {
  try {
    var t = event.source.actual
    if (!t || !t.isPlayer() || !event.entity.isMonster()) return
    t.persistentData.putInt('atheria_bilan_tues', t.persistentData.getInt('atheria_bilan_tues') + 1)
  } catch (e) {}
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('bilan').executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    var b = atheriaBilanCalcul(p)
    atheriaHudBanniere(p, 'fin', 'Bilan', 'Ta sortie en cours', b ? atheriaBilanTexte(b) : 'Rien à montrer pour l\'instant.')
    return 1
  }))
})
