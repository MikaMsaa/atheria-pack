// Atheria - survie au quotidien (Mika 16/12, point 5 : faim, soif, saisons, repas).
//
// 1) RYTHME DE LA FAIM. Mesuré sur le serveur de test : en courant, une barre pleine (20 + saturation 5) part en ~3 min,
//    et la régénération naturelle coûte 6 de fatigue par demi-cœur. Une heure de jeu « normale » (un quart du temps en
//    course, sauts, combats, soins) brûlait ~115 points de faim, soit 5 à 6 repas par heure. On rend 52 % de ce que le
//    joueur dépense : ~2 à 3 vrais repas par heure. La base (atheria_base.js) allège encore par-dessus.
//    Méthode : toutes les secondes, réserve = 4 × (faim + saturation) − fatigue ; on rend une part de la baisse
//    (d'abord en effaçant de la fatigue, sinon en saturation, jamais au-dessus de la faim). Manger fait monter la
//    réserve : rien n'est rendu ce tour-là.
//    La soif de Thirst Was Taken se calcule sur la fatigue de faim, tick par tick : ce qu'on rend ici l'allège d'autant
//    (vérifié dans le code du mod, PlayerThirst.updateExhaustion). Elle garde son réglage (0.8) : ~3 à 4 boissons par heure.
//
// 2) SAISONS DE MAYOTTE (à la place des quatre saisons de Serene Seasons, coupé sur l'île : plus d'automne rouge).
//    Deux saisons qui alternent tous les 3,5 jours réels (lundi 0 h et jeudi 12 h, heure de La Réunion) :
//    - saison des pluies (kashkazi) : averses fréquentes, l'eau de pluie se boit, les cultures poussent normalement ;
//    - saison sèche (kusi) : presque jamais de pluie, dehors en journée on a soif 25 % plus vite, les cultures loin de
//      l'eau poussent 40 % moins vite.
//    Jamais de météo forcée pendant une tempête de cendres ou un événement live (ils gèrent la pluie eux-mêmes).
//
// 3) REPAS VARIÉS (inspiré de Project Zomboid). On garde les 8 derniers aliments :
//    - 5 aliments différents ou plus parmi eux : « bien nourri », on rend 15 % de faim en plus ;
//    - le même aliment 3 fois de suite : il cale deux fois moins (saturation divisée par 2).
//    Tout s'affiche avec une icône (lisible sans lire).

var SURVIE = {
  rendu: 0.52,
  renduVarie: 0.15,
  variete: { garde: 8, bien: 5, lasse: 3 },
  cleReserve: 'atheria_survie_res',
  cleRepas: 'atheria_survie_repas',
  fuseau: 4,
  soifSecheJour: 0.25,
  cultureSeche: 0.40,
  pluie: { chanceParVerif: 0.35, dureeMin: 6, dureeMax: 14 },
  verifMeteo: 6000
}

// --- saisons -------------------------------------------------------------------------------------------------
// numéro de demi-semaine depuis une date fixe : pair = pluies, impair = sèche
function atheriaSaison() {
  var t = Date.now() + SURVIE.fuseau * 3600 * 1000
  var lundi = Date.UTC(2026, 11, 14) // lundi 14/12/2026, 0 h Réunion (en temps décalé)
  var demi = Math.floor((t - lundi) / (3.5 * 24 * 3600 * 1000))
  var pluies = ((demi % 2) + 2) % 2 == 0
  return { id: pluies ? 'pluies' : 'seche', n: demi }
}

function atheriaSaisonAnnonce(p) {
  var s = atheriaSaison()
  if (s.id == 'pluies') atheriaHudAction(p, 'minecraft:water_bucket', 'Saison des pluies : l\'eau de pluie se boit', '')
  else atheriaHudAction(p, 'minecraft:dead_bush', 'Saison sèche : garde de l\'eau sur toi', 'ambre')
}

function atheriaSurvieMeteoLibre(server) {
  var d = server.persistentData
  if (d.getLong('atheria_tempete_fin') > Date.now()) return false
  if (typeof atheriaSiegeEnCours == 'function' && atheriaSiegeEnCours()) return false
  // soirée en direct : pas de pluie de saison (au rallye, la route mouillée fait glisser les voitures dans les épingles)
  if (typeof atheriaLiveEtat == 'function' && atheriaLiveEtat(server)) return false
  // soirée du récit (sirène, lune de sang) : pas de pluie de saison non plus, la lune rouge ne se voit que par ciel dégagé
  if (typeof atheriaEvtEnCours == 'function' && atheriaEvtEnCours(server)) return false
  // 23/12 : ni le jour d'une lune de sang naturelle, pour la même raison (atheria_lunes.js)
  if (typeof lunesDeSangCeSoir == 'function' && lunesDeSangCeSoir(server.overworld())) return false
  return true
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % SURVIE.verifMeteo != 37) return
  try {
    var s = atheriaSaison(), d = server.persistentData
    if (d.getInt('atheria_saison_n') != s.n || !d.contains('atheria_saison_n')) {
      var neuf = d.contains('atheria_saison_n')
      d.putInt('atheria_saison_n', s.n)
      if (neuf) server.players.forEach(p => atheriaSaisonAnnonce(p))
    }
    if (!atheriaSurvieMeteoLibre(server)) return
    var lvl = server.overworld(), pleut = lvl.isRaining()
    if (s.id == 'seche' && pleut) server.runCommandSilent('weather clear')
    if (s.id == 'pluies' && !pleut && Math.random() < SURVIE.pluie.chanceParVerif) {
      var m = SURVIE.pluie.dureeMin + Math.floor(Math.random() * (SURVIE.pluie.dureeMax - SURVIE.pluie.dureeMin + 1))
      server.runCommandSilent('weather rain ' + (m * 60) + 's')
    }
  } catch (e) { console.error('[Atheria survie] météo ' + e) }
})

PlayerEvents.loggedIn(event => {
  var p = event.player
  // pas pour le nouveau qui attend dans sa case ou n'a pas encore lu son carnet : une seule information à la fois (22/12)
  p.server.scheduleInTicks(400, () => { try { if (p.isAlive() && !p.tags.contains('atheria_ouverture_retenu') && !(typeof ppasEnCours === 'function' && ppasEnCours(p))) atheriaSaisonAnnonce(p) } catch (e) { } })
})

// cultures en saison sèche : 40 % de pousses en moins, sauf terre arrosée (eau à 4 blocs)
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.level.block.CropGrowEvent$Pre'), event => {
  try {
    if (atheriaSaison().id != 'seche') return
    var lvl = event.getLevel(), pos = event.getPos()
    if (lvl.isClientSide()) return
    var sol = lvl.getBlockState(pos.below())
    try { if (Number(sol.getValue(Java.loadClass('net.minecraft.world.level.block.FarmBlock').MOISTURE)) >= 7 && lvl.isRainingAt(pos.above())) return } catch (x) { }
    var BP = Java.loadClass('net.minecraft.core.BlockPos'), eau = false
    for (var dx = -4; dx <= 4 && !eau; dx++) for (var dz = -4; dz <= 4 && !eau; dz++)
      if (lvl.getFluidState(new BP(pos.getX() + dx, pos.getY() - 1, pos.getZ() + dz)).is(Java.loadClass('net.minecraft.tags.FluidTags').WATER)) eau = true
    if (eau) return
    if (Math.random() < SURVIE.cultureSeche) event.setResult(Java.loadClass('net.neoforged.neoforge.event.level.block.CropGrowEvent$Pre$Result').DO_NOT_GROW)
  } catch (e) { }
})

// --- rythme de la faim --------------------------------------------------------------------------------------
function atheriaSurvieVarie(p) {
  var l = String(p.persistentData.getString(SURVIE.cleRepas) || '').split(';').filter(x => x)
  var vus = {}
  l.forEach(x => { vus[x] = 1 })
  return Object.keys(vus).length >= SURVIE.variete.bien
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 9) return
  server.players.forEach(p => {
    try {
      if (!p.isAlive() || p.isSpectator() || p.isCreative()) return
      var d = p.persistentData, f = p.getFoodData()
      var res = 4 * (f.getFoodLevel() + f.getSaturationLevel()) - f.getExhaustionLevel()
      if (d.contains(SURVIE.cleReserve)) {
        var baisse = d.getFloat(SURVIE.cleReserve) - res
        if (baisse > 0 && baisse < 60) {
          var r = baisse * (SURVIE.rendu + (atheriaSurvieVarie(p) ? SURVIE.renduVarie : 0))
          var ex = f.getExhaustionLevel()
          if (ex >= r) f.setExhaustion(ex - r)
          else {
            f.setExhaustion(0)
            var reste = (r - ex) / 4
            f.setSaturation(Math.min(f.getFoodLevel(), f.getSaturationLevel() + reste))
          }
          res = 4 * (f.getFoodLevel() + f.getSaturationLevel()) - f.getExhaustionLevel()
        }
      }
      d.putFloat(SURVIE.cleReserve, res)

      // saison sèche, dehors, en journée : la soif s'use 25 % plus vite
      if (atheriaSaison().id == 'seche') {
        var t = Number(p.level.getDayTime()) % 24000
        if (t < 12000 && p.level.canSeeSky(p.blockPosition().above())) {
          var s = typeof atheriaBaseSoif == 'function' ? atheriaBaseSoif(p) : null
          if (s) {
            var avant = d.getFloat('atheria_survie_sx'), now = Number(s.getExhaustion())
            if (d.contains('atheria_survie_sx') && now > avant) s.setExhaustion(now + (now - avant) * SURVIE.soifSecheJour)
            d.putFloat('atheria_survie_sx', Number(s.getExhaustion()))
          }
        } else d.remove('atheria_survie_sx')
      }
    } catch (e) { }
  })
})

// --- repas variés -------------------------------------------------------------------------------------------
ItemEvents.foodEaten(event => {
  var p = event.player
  if (!p || p.level.isClientSide()) return
  try {
    var id = String(event.item.id), d = p.persistentData
    var l = String(d.getString(SURVIE.cleRepas) || '').split(';').filter(x => x)
    var etaitBien = atheriaSurvieVarie(p)
    var suite = 0
    for (var i = l.length - 1; i >= 0 && l[i] == id; i--) suite++
    l.push(id)
    if (l.length > SURVIE.variete.garde) l = l.slice(l.length - SURVIE.variete.garde)
    d.putString(SURVIE.cleRepas, l.join(';'))
    var f = p.getFoodData()
    if (suite + 1 >= SURVIE.variete.lasse) {
      // on retire la moitié de la saturation que cet aliment donne (une fois le repas compté)
      var sat = 0
      try { sat = Number(event.item.get(Java.loadClass('net.minecraft.core.component.DataComponents').FOOD).saturation()) } catch (x) { sat = 0 }
      if (sat > 0) p.server.scheduleInTicks(1, () => { try { f.setSaturation(Math.max(0, f.getSaturationLevel() - sat / 2)) } catch (e) { } })
      atheriaHudAction(p, id, 'Encore ça ? Ça cale moins. Varie tes repas', 'ambre')
    } else if (!etaitBien && atheriaSurvieVarie(p)) {
      atheriaHudAction(p, 'minecraft:cake', 'Repas variés : tu as moins faim', 'vert')
    }
  } catch (e) { }
})
