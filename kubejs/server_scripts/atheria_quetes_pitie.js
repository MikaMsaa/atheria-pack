// Objets de quête garantis (audit des chapitres 1 et 2, Mika 6/12 : « perfectionner la première semaine de jeu »).
// Les papiers du dossier CAF, la batterie, les bidons et l'antifongique ne tombaient qu'au hasard (3 à 6 % par coffre) :
// certains joueurs ouvraient 80 coffres sans RIB, et la photo de famille du « bouchon » n'était dans aucun coffre de la carte.
// Ici, tant qu'une quête ouverte attend un de ces objets et que le joueur ne l'a pas, chaque coffre Lootr (une copie par
// joueur) qu'il ouvre pour la première fois fait monter un compteur ; au seuil, l'objet est glissé dans ce coffre.
// Rouvrir le même coffre ne compte pas. Un objet trouvé normalement remet le compteur à zéro.
// [code de la quête, identifiant de la tâche, objet, seuil de coffres, zone facultative [x1, z1, x2, z2], où chercher]
var PITIE = {
  regles: [
    ['2ED5CAB404CB326D', '3A35C4153427B870', 'atheria:photo_identite', 5],
    ['2ED5CAB404CB326D', '6CEE822F8AD4AAFD', 'atheria:justificatif', 5],
    ['2ED5CAB404CB326D', '3B92E81B4BE9CA3C', 'atheria:rib', 5],
    ['48311CE445AC1AFC', '50DABC5A7E222863', 'atheria:plaque_identite', 2, [2255, -2140, 2650, -1950]],
    ['6FAA6F14DCE6D3BD', '03B326E2255AD908', 'atheria:batterie', 4],
    ['6FAA6F14DCE6D3BD', '78D368E916DC522D', 'atheria:bidon_essence', 3],
    ['7C42030B69105FC6', '46923B619D82D81E', 'atheria:bidon_essence', 3],
    // « fouiller les coffres des taxis abandonnés » : la photo tombe dans un coffre près d'une épave (véhicule MTS à
    // 32 blocs ou moins) ; si le joueur n'en trouve pas, elle finit par tomber ailleurs après 8 coffres
    ['4B23934C2C40F8A5', '61BA1E1BBD1634F3', 'atheria:photo_famille', 2, null, { pres: 'mts:builder_existing', rayon: 32, repli: 8 }],
    ['6D2175E423E205B2', '1ACCD454FE56AC5A', 'atheria:antifongique', 4]
  ],
  vus: 'atheria_pitie_vus',      // positions des coffres déjà comptés (les 300 derniers)
  J: null
}

function pitieJ() {
  if (!PITIE.J) PITIE.J = {
    F: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    P: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return PITIE.J
}

function pitieCompte(p, id) {
  var n = 0
  qautoSources(p).forEach(s => { if (String(s.pile.id) === id) n += s.pile.count })
  return n
}

// combien il en manque encore pour cette tâche (0 si la quête n'est pas ouverte ou déjà faite)
function pitieManque(p, r) {
  var J = pitieJ(), f = J.F.INSTANCE
  var t = f.getTask(J.P.parseCodeString(r[1]))
  if (!t) return 0
  var td = J.TD.get(p)
  if (!td.canStartTasks(t.getQuest()) || td.isCompleted(t)) return 0
  var reste = Number(t.getMaxProgress()) - Number(td.getProgress(t))
  return Math.max(0, reste - pitieCompte(p, r[2]))
}

// une case vide, sinon la dernière case qui ne tient pas un objet d'Atheria (le butin ordinaire cède sa place)
function pitieLibre(inv) {
  var repli = -1
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (st.isEmpty()) return i
    if (String(st.id).indexOf('atheria:') !== 0) repli = i
  }
  return repli
}

PlayerEvents.chestOpened(event => {
  var p = event.player
  if (!p || p.isSpectator() || p.isCreative()) return
  // seulement les coffres Lootr : leur inventaire (une copie par joueur) porte l'identifiant du coffre
  var inv = event.getInventory(), cle = null
  try { cle = String(inv.getInfo().getInfoUUID()).substring(0, 13) } catch (e) { return }
  if (!cle) return
  var vus = String(p.persistentData.getString(PITIE.vus) || '')
  var liste = vus ? vus.split(';') : []
  if (liste.indexOf(cle) >= 0) return
  liste.push(cle)
  if (liste.length > 300) liste = liste.slice(liste.length - 300)
  p.persistentData.putString(PITIE.vus, liste.join(';'))
  // le coffre est rempli à l'ouverture : on regarde ce qu'il contient déjà
  var dedans = {}
  for (var i = 0; i < inv.getContainerSize(); i++) { var st = inv.getItem(i); if (!st.isEmpty()) dedans[String(st.id)] = true }
  var donne = {}
  PITIE.regles.forEach(r => {
    if (donne[r[2]]) return
    var z = r[4]
    if (z && (p.x < z[0] || p.x > z[2] || p.z < z[1] || p.z > z[3])) return
    var k = 'atheria_pitie_' + r[1]
    if (pitieManque(p, r) <= 0) { p.persistentData.remove(k); return }
    if (dedans[r[2]]) { p.persistentData.remove(k); return }
    var n = p.persistentData.getInt(k) + 1
    if (r[5]) {
      // compteur général (repli) + compteur des coffres près d'une épave
      var kp = k + '_pres', np = p.persistentData.getInt(kp)
      var R = r[5].rayon, AABB = Java.loadClass('net.minecraft.world.phys.AABB'), pres = false
      p.level.getEntities(null, new AABB(p.x - R, p.y - 16, p.z - R, p.x + R, p.y + 16, p.z + R)).forEach(e => { if (String(e.type) == r[5].pres) pres = true })
      if (pres) np++
      if (np < r[3] && n < r[5].repli) { p.persistentData.putInt(k, n); p.persistentData.putInt(kp, np); return }
      p.persistentData.remove(kp)
    } else if (n < r[3]) { p.persistentData.putInt(k, n); return }
    var slot = pitieLibre(inv)
    if (slot < 0) return   // coffre plein d'objets d'Atheria : ce sera le suivant
    inv.setItem(slot, Item.of(r[2]))
    inv.setChanged()
    p.persistentData.remove(k)
    donne[r[2]] = true
    console.info('[pitie] ' + p.username + ' : ' + r[2] + ' placé dans le coffre ' + inv.getInfo().getInfoPos())
  })
})
