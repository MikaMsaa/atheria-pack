// Atheria - cinématiques de « L'attaque de Longoni » (atheria_live_siege.js), jouées par le mod Récit.
// Quatre films, calculés pour chaque joueur (la caméra revient toujours se poser dans ses yeux, sans saut d'image) :
//   entrée (21 s)   le mur et ses gardes, l'avenue, la horde au bout, le titre ;
//   vague (8 s)     la vedette de la vague, figée sur la RN1, filmée de près ; son nom et comment la combattre ;
//   boss (11 s)     l'Obusier au bout de l'avenue, de loin puis en contre-plongée ;
//   fin             victoire : l'aube sur le champ de bataille, les gardes, le titre, le podium ; défaite : la porte.
// Les titres sont en style « choc » (Récit 1.1.4, Mika 12/12 : « pas assez impactant visuellement »).
// Pendant un film le joueur est invulnérable, invisible des monstres, et le reste 3 s après (atheria_cinematiques_protection.js).
// Aucun film n'est passable : tout le monde reprend la main au même moment.
// Les trajets de caméra sont en coordonnées du monde (origine 0 0 0) : ils ne dépendent pas de l'endroit où le joueur regarde.
var SIEGE_CINE = { introSec: 21 }

function siegeCineLancer(p, scenario, duree) {
  try {
    if (typeof LCINE !== 'object') return false
    var json = JSON.stringify(scenario)
    var nom = 'siege_' + ('' + p.username).toLowerCase()
    LCINE.Donnees.CINEMATIQUES.put(nom, new LCINE.Cine(json, duree, 'jamais', LCINE.JsonParser.parseString(json).getAsJsonObject()))
    atheriaCineEcranLibre(p)
    if (!LCINE.Protection.lancerCinematique(p, nom)) return false
    if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 1)
    return true
  } catch (e) {
    console.error('[Atheria siège] cinématique pour ' + p.username + ' : ' + e)
    return false
  }
}

// petit outil : construit les plans et les coupes
function siegeCineFilm() {
  var film = { plans: [], ev: [], t: 0 }
  film.plan = (duree, pts, regard, extra) => {
    if (film.plans.length) { film.ev.push({ t: lcR(film.t - 0.3), fondu: 'fermeture', duree: 0.3 }); film.ev.push({ t: lcR(film.t), fondu: 'ouverture', duree: 0.4 }) }
    var pl = { duree: duree, doux: true, points: pts.map(q => { var o = { pos: [lcR(q[0]), lcR(q[1]), lcR(q[2])] }; if (q[3] != null) o.fov = q[3]; return o }) }
    if (regard) pl.regard = regard
    if (extra) Object.keys(extra).forEach(k => pl[k] = extra[k])
    film.plans.push(pl)
    film.t += duree
    return film
  }
  // dernier plan : la caméra revient derrière le joueur puis dans ses yeux
  film.retour = p => {
    var rg = lcRegard(p), pr = lcPlanRetour(p.level, [p.x, p.y, p.z], rg[0], rg[1])
    film.ev.push({ t: lcR(film.t - 0.3), fondu: 'fermeture', duree: 0.3 }); film.ev.push({ t: lcR(film.t), fondu: 'ouverture', duree: 0.4 })
    film.plans.push({ duree: 2.5, doux: true, points: pr.map(o => ({ pos: [lcR(o.pos[0]), lcR(o.pos[1]), lcR(o.pos[2])], lacet: o.lacet, tangage: o.tangage })) })
    film.t += 2.5
    return film
  }
  film.scenario = (noir) => ({
    _aide: 'Cinématique de l\'attaque de Longoni, calculée par kubejs/server_scripts/atheria_live_siege_cine.js',
    passable: 'jamais', origine: [0, 0, 0], attente: 0, entree: noir ? 0 : 1.2, bandes: true, debut_noir: !!noir, eviter_sol: false,
    montrer_joueur: true, plans: film.plans, evenements: film.ev
  })
  return film
}

// ---------- entrée ----------
// avance : secondes de noir ajoutées avant le film (0 = départ normal)
function siegeCineIntro(ctx, p, avance) {
  var f = siegeCineFilm()
  // 1. au-dessus de Longoni, la caméra descend vers le mur et l'avenue
  // (la caméra s'arrête à plus de 24 blocs des joueurs rangés devant la porte : en deçà, le mod Récit la ramène vers le
  // joueur dès qu'un bloc les sépare, et le mur est entre les deux)
  f.plan(5, [[2489.5, 94, -2996], [2489.5, 88, -2984], [2489.5, 84, -2973]], [2489.5, 66, -2905])
  f.ev.push({ t: 0, fondu: 'ouverture', duree: 1.2 })
  f.ev.push({ t: 0.3, son: 'minecraft:event.raid.horn', volume: 0.9, hauteur: 0.6 })
  f.ev.push({ t: 0.9, texte: 'PAF, haut-parleur : horde en vue sur la RN1. Tous les survivants à la porte du district.', duree: 4 })
  // 2. le chemin de ronde : les gardes en position
  // Le point visé est en l'air, cinq blocs devant le mur : le mod Récit rapproche la caméra de ce qu'elle filme dès qu'un
  // bloc ou un personnage se trouve entre les deux. Visé sur le chemin de ronde, il collait la caméra au dos d'un garde.
  f.plan(4, [[2478, 72.6, -2946], [2488, 73.4, -2945], [2498, 72.6, -2946]], [2488.5, 74.2, -2953.5])
  f.ev.push({ t: 5.3, son: 'minecraft:block.bell.use', volume: 0.8, hauteur: 0.5 })
  f.ev.push({ t: 5.6, texte: 'Les gardes de la PAF tiennent le mur. Ils tirent avec toi.', duree: 3.2 })
  // 3. l'avenue, au ras du sol, vers le sud
  // (voie de gauche : au milieu de la chaussée une épave se trouvait sur le trajet)
  // Départ six blocs devant le premier rang, pour ne pas filmer à travers les joueurs. Le point visé est sur la même
  // voie, à moins de 48 blocs et sans aucun bloc sur la ligne de vue (vérifié au banc) : au-delà de 48 blocs le mod Récit
  // prend les yeux du joueur comme repère et colle la caméra à lui dès qu'un autre joueur se trouve entre les deux.
  f.plan(5, [[2485.5, 67.6, -2936], [2485.5, 67.9, -2921], [2485.5, 68.2, -2906]], [2485.5, 68.4, -2888])
  f.ev.push({ t: 9.6, son: 'minecraft:entity.zombie.ambient', volume: 1, hauteur: 0.6 })
  f.ev.push({ t: 11.2, son: 'minecraft:entity.zombie_villager.ambient', volume: 1, hauteur: 0.5 })
  f.ev.push({ t: 9.8, texte: 'Ils arrivent par l\'avenue.', duree: 3.6 })
  // 4. derrière la horde : la porte au loin, le titre
  f.plan(4.5, [[2482.5, 67.2, -2859], [2489.5, 68.2, -2857.5], [2496.5, 69.2, -2859]], [2488, 70, -2958], { })
  f.ev.push({ t: 14.4, son: 'minecraft:entity.ravager.roar', volume: 0.7, hauteur: 0.5 })
  // titre « choc » du mod Récit 1.1.4 (grande affiche qui s'écrase à l'écran) ; un Récit plus ancien montre l'ancien titre discret
  f.ev.push({ t: 14.6, titre: 'L\'ATTAQUE DE LONGONI', sur_titre: 'La PAF appelle tous les survivants', sous_titre: 'Tiens la porte du district', style: 'choc', duree: 3.9 })
  f.ev.push({ t: 14.75, son: 'minecraft:entity.lightning_bolt.impact', volume: 0.7, hauteur: 0.5 })
  f.retour(p)
  SIEGE_CINE.introSec = Math.ceil(f.t)
  if (avance) {
    // après la téléportation, le client charge la porte : 4 à 5 s de ville à moitié chargée (PC 25/12). Le film part donc
    // tout de suite, l'écran reste noir et l'image s'ouvre 1,5 s plus tard ; plans, sons et vagues gardent leurs instants
    f.ev.forEach(e => { e.t = lcR(e.t + avance) })
    f.ev[0].t = lcR(avance + 1.5)
    f.plans.unshift({ duree: avance, doux: false, points: [f.plans[0].points[0]], regard: f.plans[0].regard })
    f.t += avance
  }
  return siegeCineLancer(p, f.scenario(true), f.t)
}

// une position de caméra libre autour d'une cible : on essaie le nord (côté porte), puis les autres côtés
function siegeCineAutour(level, c, rayon, haut) {
  var essais = [-90, -60, -120, -30, -150, 0, 180, 90, 60, 120]   // degrés ; -90 = au nord de la cible
  for (var i = 0; i < essais.length; i++) {
    var a = essais[i] * Math.PI / 180
    var A = [c[0] + Math.cos(a - 0.35) * rayon * 1.6, c[1] + haut, c[2] + Math.sin(a - 0.35) * rayon * 1.6]
    var B = [c[0] + Math.cos(a + 0.25) * rayon, c[1] + haut + 0.4, c[2] + Math.sin(a + 0.25) * rayon]
    var cible = [c[0], c[1] + 1.2, c[2]]
    try { if (lcChemin(level, [A, B]) && lcTrajet(level, B, [cible[0], cible[1] + 0.6, cible[2]])) return [A, B] } catch (e) { }
  }
  return [[c[0] + 2, c[1] + haut + 4, c[2] - rayon * 1.6], [c[0] + 1, c[1] + haut + 3, c[2] - rayon]]
}

// ---------- une vague : sa vedette ----------
function siegeCineVague(ctx, p, v, uuid, cible, duree) {
  var vague = SIEGE_VAGUES[v], level = p.level
  if (!cible) return false
  var f = siegeCineFilm()
  if (vague.boss) {
    // de loin, au téléobjectif, depuis le pied de la porte ; puis en contre-plongée, tout près
    var loin = { regard_decalage: [0, 5, 0] }
    if (uuid) loin.regard_entite = uuid
    f.plan(4.5, [[2489.5, 67.0, -2932, 45], [2489.5, 67.3, -2920, 32]], [cible[0], cible[1] + 5, cible[2]], loin)
    f.ev.push({ t: 0.2, son: 'minecraft:entity.warden.roar', volume: 1.2, hauteur: 0.5 })
    f.ev.push({ t: 0.8, texte: 'Quelque chose d\'énorme remonte l\'avenue.', duree: 3.4 })
    var pres = { regard_decalage: [0, 6, 0] }
    if (uuid) pres.regard_entite = uuid
    f.plan(4.5, [[cible[0] - 8, cible[1] + 1.2, cible[2] - 12], [cible[0], cible[1] + 1.6, cible[2] - 14], [cible[0] + 8, cible[1] + 2.4, cible[2] - 12]], [cible[0], cible[1] + 6, cible[2]], pres)
    f.ev.push({ t: 4.7, son: 'minecraft:entity.ender_dragon.growl', volume: 1, hauteur: 0.5 })
    f.ev.push({ t: 4.9, titre: 'L\'OBUSIER', sur_titre: 'Vague ' + (v + 1) + ' sur ' + SIEGE_VAGUES.length + ' · la dernière', style: 'choc', duree: 2.3 })
    f.ev.push({ t: 5.05, son: 'minecraft:entity.lightning_bolt.impact', volume: 0.7, hauteur: 0.5 })
    f.ev.push({ t: 7.2, texte: vague.texte, duree: 4 })
    f.retour(p)
    return siegeCineLancer(p, f.scenario(false), f.t)
  }
  var haut = vague.cle == 'koros' || vague.cle == 'nids' ? 1.6 : 1.1
  var cam = siegeCineAutour(level, cible, vague.cle == 'koros' || vague.cle == 'nids' ? 6.5 : 4.5, haut)
  var extra = { regard_decalage: [0, vague.cle == 'koros' ? 2.2 : 1.3, 0] }
  if (uuid) extra.regard_entite = uuid
  f.plan(5.5, [cam[0], cam[1]], [cible[0], cible[1] + 1.3, cible[2]], extra)
  var sons = { sauteurs: 'minecraft:entity.fox.screech', sirenes: 'minecraft:entity.ghast.scream', koros: 'minecraft:entity.ravager.roar', nids: 'minecraft:block.sculk_shrieker.shriek' }
  f.ev.push({ t: 0.4, son: sons[vague.cle] || 'minecraft:entity.zombie.ambient', volume: 1, hauteur: 0.6 })
  f.ev.push({ t: 0.5, titre: vague.vedetteNom.toUpperCase(), sur_titre: 'Vague ' + (v + 1) + ' sur ' + SIEGE_VAGUES.length, style: 'choc', duree: 2.2 })
  f.ev.push({ t: 0.65, son: 'minecraft:entity.lightning_bolt.impact', volume: 0.6, hauteur: 0.6 })
  f.ev.push({ t: 2.7, texte: vague.texte, duree: 4.6 })
  f.retour(p)
  return siegeCineLancer(p, f.scenario(false), f.t)
}

// ---------- fin ----------
// rend la durée du film (pour attendre sa fin avant les récompenses), ou 0 s'il n'a pas pu partir
function siegeCineFin(ctx, p, victoire) {
  var d = ctx.d, f = siegeCineFilm()
  if (victoire) {
    // 1. le champ de bataille, la caméra monte pendant que le jour se lève à l'est
    f.plan(6, [[2478, 69, -2930], [2472, 76, -2938], [2466, 85, -2946]], [2505, 77, -2926])
    f.ev.push({ t: 0, fondu: 'ouverture', duree: 1 })
    f.ev.push({ t: 0.8, texte: 'L\'Obusier est tombé. Le jour se lève sur Longoni.', duree: 4.6 })
    // 2. le mur et ses gardes, vus d'en bas ; le podium
    // (au-dessus des têtes : les joueurs sont rassemblés juste devant la porte, à hauteur d'homme l'un d'eux bouchait l'image)
    f.plan(9, [[2489.5, 71, -2934], [2489.5, 72.2, -2941]], [2488.5, 74.2, -2953.5])
    var cl = siegeClassement(ctx).slice(0, 3)
    var lignes = cl.map((x, i) => (i + 1) + '. ' + x[0] + ' : ' + x[1] + ' points, ' + ((d.j[x[0]] || {}).k || 0) + ' infectés')
    lignes.push('Porte du district : ' + d.integrite + ' %')
    f.ev.push({ t: 6.2, titre: 'LE DISTRICT A TENU', sur_titre: 'Victoire', sous_titre: 'L\'Obusier est tombé', style: 'choc', duree: 3 })
    f.ev.push({ t: 6.35, son: 'minecraft:ui.toast.challenge_complete', volume: 0.9, hauteur: 0.8 })
    // une ligne par défenseur : le mod Récit met les lignes bout à bout, sans retour à la ligne elles se suivaient (PC 25/12)
    f.ev.push({ t: 9.4, carte: { titre: 'Les meilleurs défenseurs', lignes: lignes.map((l, i) => i ? '\n' + l : l), icone: 'minecraft:shield' }, duree: 5.3 })
  } else {
    f.plan(6, [[2488.5, 67.4, -2949], [2488.5, 68.6, -2940], [2488.5, 70.5, -2928]], [2487.5, 69.5, -2955])
    f.ev.push({ t: 0, fondu: 'ouverture', duree: 1 })
    f.ev.push({ t: 0.3, son: 'minecraft:entity.zombie.break_wooden_door', volume: 1, hauteur: 0.5 })
    f.ev.push({ t: 0.7, titre: 'LA PORTE A CÉDÉ', sur_titre: 'District de Longoni', style: 'choc', duree: 2.7 })
    f.ev.push({ t: 3.6, texte: 'La PAF se replie derrière le second mur.', duree: 2.3 })
  }
  f.retour(p)
  return siegeCineLancer(p, f.scenario(false), f.t) ? f.t : 0
}

// essai d'un film seul (opérateurs) : /siege_cine intro | vague <n> | victoire | defaite, pendant l'attaque
ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var avec = (ctx, fn) => {
    var p = ctx.source.player, e = atheriaLiveEtat(ctx.source.server)
    if (!p || !e || e.nom != 'siege') { ctx.source.sendSystemMessage(Text.of('Pendant l\'attaque seulement (/siege lancer).')); return 0 }
    return fn(atheriaLiveCtx(ctx.source.server, e), p) ? 1 : 0
  }
  event.register(Commands.literal('siege_cine').requires(src => src.hasPermission(2))
    .then(Commands.literal('intro').executes(ctx => avec(ctx, (c, p) => siegeCineIntro(c, p))))
    .then(Commands.literal('victoire').executes(ctx => avec(ctx, (c, p) => siegeCineFin(c, p, true))))
    .then(Commands.literal('defaite').executes(ctx => avec(ctx, (c, p) => siegeCineFin(c, p, false))))
    .then(Commands.literal('vague').then(Commands.argument('n', Arg.INTEGER.create(event)).executes(ctx => avec(ctx, (c, p) => {
      var v = Math.max(1, Math.min(SIEGE_VAGUES.length, Arg.INTEGER.getResult(ctx, 'n'))) - 1
      return siegeCineVague(c, p, v, c.d.vedette || null, c.d.boss ? [c.d.boss.x, c.d.boss.y, c.d.boss.z] : [2489.5, 66, -2893.5], 8)
    })))))
})
