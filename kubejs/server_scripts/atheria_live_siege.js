// Atheria - event de l'ouverture « L'attaque de Longoni » (Mika 12/12).
// Demande : après la libération du hameau, 1 h 30 de préparation avec rappels ; les monstres peuvent alors apparaître près
// de la ville (jamais dedans) ; c'est Mika qui lance l'attaque ; tout le monde est téléporté devant la porte du district ;
// plusieurs vagues qui ne se ressemblent pas, une cinématique au début, à la fin et à chaque nouveau zombie ; les gardes
// de la PAF tirent du mur et des toits ; un seul boss à la dernière vague, attaquable seulement quand son escorte est
// morte ; personne ne doit pouvoir rester perché ou à l'abri ; bonus, missions, défis, classement des tueurs.
//
// Le soir J (opérateurs) :
//   le compte à rebours part tout seul à la première libération du hameau (/atheria_ouverture lancer), 90 minutes ;
//   /siege compte [minutes]   le (re)lancer à la main ; /siege compte stop l'arrêter
//   /siege lancer             lancer l'attaque (rien ne part sans cette commande)
//   /siege etat               où on en est
//   /siege vague <n>          passer à la vague n (1 à 6) ; /siege porte <n> remettre la porte à n %
//   /siege fin                finir maintenant en victoire, avec les récompenses ; /live stop : tout arrêter sans récompense
// Joueurs : /siege_retour ramène, pendant 15 minutes après la fin, celui qui était loin de Longoni au lancement.
//
// Cadre : atheria_live.js (présence, récompenses, insigne, podium, absents). Les créatures portent « atheria_live » et la
// marque de la soirée : elles passent sur le chemin sûr de la RN1 et sont retirées à la fin. Rien n'est posé ni cassé sur
// la carte : repères, caisses, projecteurs et bonus sont des entités d'affichage.
// Cinématiques : atheria_live_siege_cine.js (mod Récit).
var SIEGE = {
  prepMin: 90,
  rappels: [60, 30, 15, 10, 5, 3, 1],
  porte: [2487, 66, -2958], rayonPorte: 8,
  // la porte du district elle-même (mécanisme Create) : la rangée où ses battants et ses pistons se déplacent, sa bascule
  // (elle alimente = porte ouverte) et ses 4 boutons. Pendant l'attaque elle se ferme et ne se rouvre plus : mon choix du
  // 25/12, à couper ici (verrou: false) si Mika préfère la laisser libre.
  porteCreate: { rangee: [2467, 66, 2504, 69, -2959], bascule: [2485, 63, -2959], boutons: [[2480, -2958], [2491, -2958], [2480, -2960], [2491, -2960]], yBouton: 67, verrou: true },
  rayonCible: 24,                       // un joueur ne détourne un infecté de sa route qu'à moins de 24 blocs
  integrite: 100,
  porteMaxParVague: 25,                 // ce qu'une vague peut retirer au plus à la porte (sur 100) : pas de défaite avant la vague 4
  degatPorte: { base: 2, evo: 4, hyper: 10 },
  // devant la porte, sur la RN1 : hors des murs, donc ouvert à tous, même avant le contrôle de Rayek
  rassemblement: { x1: 2482, x2: 2496, z: [-2950, -2947, -2944, -2941], y: 66 },
  champ: [2360, -2975, 2640, -2770],     // x1, z1, x2, z2 : le champ de bataille (hors des murs)
  yPerche: 69.5,                         // au-dessus : perché (la rue est à 65-67 partout)
  // joueur hors d'atteinte juste au-dessus d'un infecté : à 1,6 bloc plus haut et à moins de 5 blocs, 3 passages de suite
  // (6 s) sans l'avoir touché, l'infecté le lâche 300 ticks (15 s) et reprend la route de la porte
  sousJoueur: { haut: 1.6, rayon: 5, appels: 3, ticks: 300 },
  plafond: { base: 26, parJoueur: 5, max: 70, grand: 3, grandMax: 130 },
  pauseSec: 120,                         // le répit entre deux vagues (Mika 12/12 : 2 minutes)
  // pendant le répit, ceux qui restent au pied de la porte aident à la consolider : 1 % toutes les 4 s, 10 % au plus par répit
  reparation: { rayon: 9, pasSec: 4, max: 10, points: 6 },
  // barre de vie posée sur la porte (entités d'affichage, rien sur la carte) : coin bas-ouest, longueur, hauteur
  barre: { x: 2480, y: 71.15, z: -2955.97, l: 12, h: 0.7 },   // sur le chant de la passerelle, au-dessus de l'ouverture
  vagueMaxSec: 300,                     // garde-fou : ne doit servir que si une créature est coincée (bêta 20/12 : 420 s, il partait à chaque vague)
  trainardsSec: 45,                     // 3 créatures ou moins (ou le dixième de la vague) et plus rien à lâcher : montrées après 12 s, retirées après 45 s (75 s avant le 20/12)
  invitesMax: 12,                       // créatures nées pendant une vague (Sirène, Obusier, nids) qui comptent avec elle, au plus
  porteSansApparition: 30,              // rien n'apparaît à moins de 30 blocs de la porte (bêta 20/12 : « certains zombies spawnent sur la porte »)
  bossMaxSec: 600,
  points: { base: 10, evo: 25, hyper: 80, nid: 150, boss: 400, refugie: 60, projecteur: 80, caisse: 120, bonus: 20 },
  classement: 'points',                  // 'points' (missions comprises) ou 'tues' (nombre de zombies seulement)
  boss: 'spore:howitzer', bossNom: 'l\'Obusier',
  pluie: true,
  pretArme: true,                        // la PAF prête un pistolet à qui n'a pas d'arme à feu (repris à la fin)
  // par où ils arrivent : points d'apparition, puis points de passage jusqu'à la porte
  couloirs: {
    sud: { pts: [[2489, -2866], [2490, -2852], [2478, -2840]], route: [[2489, -2900], [2488, -2940]] },
    est: { pts: [[2574, -2872], [2590, -2873]], route: [[2530, -2872], [2494, -2876], [2489, -2915], [2488, -2940]] },
    // Ouest : par la rue au nord de l'enclos (z -2876..-2872), dégagée jusqu'à l'avenue, comme la route de l'est.
    // L'ancienne route coupait par le fossé et l'enclos clôturé (x 2448-2479, z -2908..-2877), et la cour de l'ouest
    // (x 2400-2415, z -2920..-2890) est encombrée de citernes Create que la recherche de chemin croit traversables :
    // au banc du 23/12, les infectés de l'ouest s'y entassaient et n'arrivaient pas.
    ouest: { pts: [[2406, -2880], [2416, -2875]], route: [[2440, -2873], [2484, -2874], [2489, -2900], [2488, -2940]] }
  },
  // fusées éclairantes de la PAF, tirées quand la nuit tombe (vague 3) : la porte, l'avenue, la rue de l'est, la rue de l'ouest
  fusees: [[2484, -2946], [2494, -2946], [2485, -2926], [2493, -2906], [2486, -2886], [2492, -2866], [2488, -2848],
    [2512, -2876], [2534, -2872], [2556, -2873], [2578, -2872], [2466, -2874], [2446, -2874], [2426, -2874], [2408, -2878]],
  // gardes en plus des six postes de « La première nuit » : les deux tours de la porte, le toit du grand immeuble
  // derrière le mur, et un toit du faubourg
  postes: [[2474, 76, -2957, 'garde_02', 'Houmadi'], [2495, 76, -2957, 'garde_06', 'Nassur'],
    [2458, 86, -2966, 'garde_09', 'Abdou'], [2470, 86, -2966, 'garde_10', 'Echati'], [2510, 71, -2930, 'garde_11', 'Soilihi']],
  // heure du monde selon le moment (crépuscule, nuit noire, aube à la victoire)
  // l'heure raconte la soirée : coucher du soleil à l'entrée, crépuscule pour les deux premières vagues, nuit noire pour les
  // Sirènes et les Koros, fin de nuit pour les nids, premières lueurs pour l'Obusier (on le voit), lever du soleil à la victoire
  heures: { intro: 12600, v1: 12900, v2: 13300, v3: 15000, v4: 18000, v5: 21800, v6: 23000, aube: 23850 },
  bonus: {
    munitions: { nom: 'Munitions pour tous', icone: 'minecraft:gunpowder', poids: 4 },
    soins: { nom: 'Soins pour tous', icone: 'atheria:trousse_soins', poids: 3 },
    double: { nom: 'Points doublés, 30 secondes', icone: 'minecraft:gold_ingot', poids: 3 },
    mortel: { nom: 'Tir mortel, 20 secondes', icone: 'minecraft:nether_star', poids: 2 },
    mortier: { nom: 'Frappe de mortier', icone: 'minecraft:firework_rocket', poids: 2 },
    reparation: { nom: 'Porte réparée', icone: 'minecraft:anvil', poids: 2 }
  },
  bonusChance: 0.05, bonusEcartSec: 20, bonusGaranti: 26, bonusDureeSec: 28,
  recompenses: { podium: [60, 40, 25], victoire: 15, medaille: 8 }
}

// Les six vagues. total : [fixe, par joueur]. types : [créature, poids]. elites : [créature, fixe, par 4 joueurs].
// poussees : secondes, depuis le début de la vague, où part chaque part égale de la vague (voir siegePousseePermis).
var SIEGE_VAGUES = [
  { cle: 'maree', nom: 'La marée', vedette: 'spore:inf_human', vedetteNom: 'Les Contaminés', heure: 'v1',
    texte: 'Ils montent par la RN1, en nombre. Reste devant la porte et abats tout ce qui approche.',
    couloirs: ['sud'], total: [16, 8], poussees: [0, 35, 70, 105], elites: [],
    types: [['minecraft:zombie', 4], ['minecraft:husk', 1], ['spore:inf_human', 4], ['spore:inf_villager', 2], ['spore:inf_wanderer', 1]] },
  { cle: 'sauteurs', nom: 'Les Sauteurs', vedette: 'spore:leaper', vedetteNom: 'Les Sauteurs', heure: 'v2', mission: 'refugies',
    texte: 'Ils bondissent par-dessus les barricades. Ne reste jamais seul.',
    couloirs: ['sud', 'est'], total: [14, 7], poussees: [0, 30, 60, 90], elites: [],
    types: [['spore:leaper', 3], ['spore:slasher', 3], ['spore:jagd', 2], ['spore:stalker', 1], ['spore:inf_human', 4], ['spore:inf_villager', 2]] },
  { cle: 'sirenes', nom: 'La nuit des Sirènes', vedette: 'spore:howler', vedetteNom: 'Les Sirènes', heure: 'v3', mission: 'projecteurs', pluie: true,
    texte: 'Leur cri appelle des renforts. Abats les Sirènes en premier.',
    couloirs: ['sud', 'est', 'ouest'], total: [16, 7], poussees: [0, 27, 54, 81], elites: [],
    types: [['spore:howler', 2], ['spore:spitter', 3], ['spore:mephitic', 1], ['spore:braiomil', 2], ['spore:inf_husk', 3], ['spore:inf_human', 4]] },
  { cle: 'koros', nom: 'Les Koros', vedette: 'spore:ogre', vedetteNom: 'Les Koros', heure: 'v4', mission: 'caisses', pluie: true,
    texte: 'Leur carapace encaisse les balles. Il faut des munitions, et tirer à plusieurs.',
    couloirs: ['sud', 'ouest'], total: [12, 6], poussees: [0, 30, 60, 90], elites: [['spore:ogre', 1, 1]],
    types: [['spore:brute', 3], ['spore:knight', 3], ['spore:griefer', 2], ['spore:volatile', 2], ['spore:inf_pillager', 2], ['spore:inf_human', 2]] },
  { cle: 'nids', nom: 'Les nids', vedette: 'spore:hivetumor', vedetteNom: 'Les Nids', heure: 'v5', mission: 'nids',
    texte: '3 nids ont poussé dans le faubourg. Tant qu\'ils vivent, les infectés reviennent. Va les détruire.',
    couloirs: ['sud', 'est', 'ouest'], total: [8, 4], elites: [['spore:wendigo', 1, 0]],
    types: [['spore:busser', 3], ['spore:gargoyle', 2], ['spore:bloater', 2], ['spore:thorn', 2], ['spore:inf_human', 3], ['spore:scavenger', 2]] },
  { cle: 'obusier', nom: 'L\'Obusier', vedette: null, vedetteNom: 'L\'Obusier', heure: 'v6', boss: true,
    texte: 'Tant que son escorte vit, rien ne l\'entame. Élimine l\'escorte, puis tire sur lui.',
    couloirs: ['sud', 'est', 'ouest'], total: [6, 3], elites: [],
    types: [['spore:knight', 3], ['spore:brute', 2], ['spore:slasher', 2], ['spore:spitter', 2], ['spore:howler', 1], ['spore:inf_human', 3]] }
]

var SIEGE_BASE = /^(minecraft:(zombie|husk|zombie_villager|drowned)|spore:inf_[a-z_]+)$/
var SIEGE_HYPER = /^spore:(wendigo|inquisitor|brot|ogre|hevoker|hvindicator|grober|stahl|hollen)$/
var SIEGE_NOMS = { 'spore:leaper': 'Sauteur', 'spore:slasher': 'Sauteur', 'spore:howler': 'Sirène', 'spore:spitter': 'Cracheur', 'spore:mephitic': 'Cracheur',
  'spore:brute': 'Koro', 'spore:ogre': 'Koro', 'spore:gargoyle': 'Koro', 'spore:griefer': 'Saboteur', 'spore:volatile': 'Gonflé', 'spore:busser': 'Gonflé',
  'spore:bloater': 'Gonflé', 'spore:knight': 'Soldat de la ICE', 'spore:braiomil': 'Chimik', 'spore:stalker': 'Rôdeur', 'spore:wendigo': 'Wendigo',
  'spore:hivetumor': 'Tumeur-ruche', 'spore:howitzer': 'Obusier' }

// ce qui se lit à chaque tick : gardé en mémoire, recalculé chaque seconde depuis l'état enregistré (survit à /reload)
var SIEGE_VIF = { phase: '', invites: 0, abords: false, chemin: false, heure: false, actif: false, marque: '', double: 0, mortel: 0, bossCoup: 1, dedans: {}, recent: {}, touche: {} }
var SiegeAABB = Java.loadClass('net.minecraft.world.phys.AABB')

// ---------- compte à rebours (hors soirée) ----------
function siegeMeta(server) {
  var brut = String(server.persistentData.getString('atheria_siege') || '')
  try { return brut ? JSON.parse(brut) : {} } catch (e) { return {} }
}
function siegeMetaEcrire(server, m) { server.persistentData.putString('atheria_siege', JSON.stringify(m)) }

// lus par atheria_spawn_sur.js (abords de Longoni et chemin de la RN1 rouverts aux monstres) et atheria_cycle.js (horloge)
function atheriaSiegeAbordsOuverts() { return SIEGE_VIF.abords }
function atheriaSiegeCheminOuvert() { return SIEGE_VIF.chemin }
function atheriaSiegeHeure() { return SIEGE_VIF.heure }
// vrai pendant l'attaque : les autres mises en scène (lunes, fil rouge, conseils) se taisent
function atheriaSiegeEnCours() { return SIEGE_VIF.actif }

function siegeDuree(min) {
  if (min >= 60) { var h = Math.floor(min / 60), r = min % 60; return h + ' h' + (r ? ' ' + (r < 10 ? '0' : '') + r : '') }
  return min + ' minute' + (min > 1 ? 's' : '')
}

// « differe » (secondes) : l'annonce attend ce délai, le compte à rebours tourne déjà (gardé dans l'état : survit à /reload)
function atheriaSiegeCompte(server, minutes, differe) {
  var m = siegeMeta(server)
  var mn = minutes == null ? SIEGE.prepMin : minutes
  m.fin = Date.now() + mn * 60000; m.dits = {}; m.pret = false; delete m.arrete
  if (differe) m.annonce = Date.now() + differe * 1000; else delete m.annonce
  siegeMetaEcrire(server, m)
  SIEGE_VIF.abords = true
  if (!differe) siegeCompteAnnoncer(server, mn)
  return 'Compte à rebours lancé : ' + siegeDuree(mn) + '. Rappels automatiques. Tu lances l\'attaque avec /siege lancer.'
}

// Découverte progressive (atheria_progressif.js, mod atheria_hud) : le HUD d'un débutant (moins de 1 h de jeu) écarte les
// annonces radio à tout le serveur tant que sa radio n'est pas ouverte, puis n'en garde qu'une toutes les 3 min. Le soir
// d'ouverture, c'est tout le monde 90 s après la sortie des cases : le cor sonnait sans un mot (vrai client, 24/12).
// Le compte à rebours part donc joueur par joueur : bannière pour le débutant (elle attend la fin d'un dialogue ouvert),
// radio de la PAF pour les autres. Jamais les deux.
function siegeCompteDire(server, radio, titre, court) {
  server.players.forEach(p => {
    var e = typeof atheriaProgEtat === 'function' ? atheriaProgEtat(p) : null
    if (e && (!e.radio || e.debutant)) atheriaHudBanniere(p, 'danger', 'La PAF annonce', titre, court)
    else atheriaHudRadio(p, 'paf', radio)
  })
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.radio('paf', '', radio))
}

function siegeCompteAnnoncer(server, mn) {
  server.runCommandSilent('execute as @a at @s run playsound minecraft:event.raid.horn hostile @s ~ ~ ~ 0.5 0.8')
  siegeCompteDire(server, 'Une horde marche sur le district de Longoni. Elle sera à la porte du district dans ' + siegeDuree(mn) + '. Trouve une arme, des soins et des munitions. Dehors, les abords du district ne sont plus sûrs.',
    'Une horde marche sur Longoni', 'Elle sera à la porte du district dans ' + siegeDuree(mn) + '. Trouve une arme, des soins et des munitions.')
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:bell', 'La PAF annonce une horde en marche vers le district de Longoni.', 'rouge')
  // les joueurs pas encore connectés l'apprennent sur le Discord (hors plafond d'annonces : atheria_discord 1.1.5)
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.majeur('danger', 'Une horde marche sur Longoni', 'Elle sera à la porte du district dans ' + siegeDuree(mn) + '. Connecte-toi pour défendre le district.'))
}

function atheriaSiegeDepuisOuverture(server) {
  var m = siegeMeta(server)
  // « arrete » : Mika a arrêté le compte à rebours (/siege compte stop). Le mode du jour 1 dure 24 h : sans cette marque,
  // la sortie de case du retardataire suivant le relançait pour 1 h 30, avec le cor, l'annonce à tous et celle du Discord.
  if (m.fin || m.joue || m.arrete || atheriaLiveEtat(server)) return
  // 22/12 : le cor et la radio tombaient à la seconde où le nouveau joueur ouvrait les yeux dans sa case, par-dessus le
  // plan du réveil et le « Suis-le » du chien. L'annonce attend 90 s ; l'attaque reste à 1 h 30 de la sortie des cases.
  console.info('[Atheria siège] ' + atheriaSiegeCompte(server, null, 90))
}

// La cérémonie d'ouverture commence (« activer », puis premier « lancer ») : ce qui reste d'un essai fait avant est effacé
// (compte à rebours, arrêté ou non, et attaque d'essai jouée). Sans ça, après une répétition faite une fois le serveur
// remis à neuf, le compte à rebours ne partait pas à la sortie des cases le vrai soir, et l'attente dans les cases
// comptait dans les 3 h sans PvP (atheria_pvp_debutant.js). Jamais pendant une soirée en cours.
function atheriaSiegeRemettre(server) {
  var m = siegeMeta(server)
  if (atheriaLiveEtat(server) || !(m.fin || m.joue || m.finie || m.arrete)) return false
  siegeMetaEcrire(server, {}); SIEGE_VIF.abords = false
  console.info('[Atheria siège] essais d\'avant effacés : le compte à rebours partira à la sortie des cases')
  return true
}

function siegeOperateurs(server, texte) {
  server.players.forEach(p => { if (p.hasPermissions(2)) p.tell(Text.gold('[Attaque de Longoni] ' + texte)) })
  console.info('[Atheria siège] ' + texte)
}

function siegeCompteTick(server) {
  var m = siegeMeta(server)
  if (!m.fin) { SIEGE_VIF.abords = false; return }
  SIEGE_VIF.abords = true
  var reste = m.fin - Date.now()
  if (reste > 0) {
    if (m.annonce) {
      if (Date.now() < m.annonce) return
      delete m.annonce; siegeMetaEcrire(server, m)
      siegeCompteAnnoncer(server, Math.round(reste / 60000))
    }
    SIEGE.rappels.forEach(mn => {
      if (reste <= mn * 60000 && reste > (mn - 1) * 60000 && !m.dits['r' + mn]) {
        m.dits['r' + mn] = true
        siegeMetaEcrire(server, m)
        siegeCompteDire(server, 'La horde sera à la porte du district de Longoni dans ' + siegeDuree(mn) + '. Au signal, tout le monde sera amené à la porte.',
          'La horde arrive dans ' + siegeDuree(mn), 'Au signal, tout le monde sera amené à la porte du district de Longoni.')
        if (mn <= 5) server.runCommandSilent('execute as @a at @s run playsound minecraft:block.bell.use hostile @s ~ ~ ~ 0.7 0.6')
      }
    })
    return
  }
  if (!m.pret) {
    m.pret = true; m.depuis = Date.now()
    siegeMetaEcrire(server, m)
    siegeCompteDire(server, 'La horde est en vue. Tenez-vous prêts : l\'appel à la porte du district peut tomber d\'une seconde à l\'autre.',
      'La horde est en vue', 'L\'appel à la porte du district peut tomber d\'une seconde à l\'autre.')
    siegeOperateurs(server, 'compte à rebours terminé. Lance l\'attaque quand tu veux : /siege lancer')
  } else if (Date.now() - m.depuis > 300000) {
    // toutes les 5 minutes tant que l'attaque n'est pas lancée : rappel à Mika seulement
    m.depuis = Date.now()
    siegeMetaEcrire(server, m)
    siegeOperateurs(server, 'les joueurs attendent. /siege lancer pour démarrer.')
  }
}

// ---------- outils ----------
function siegeClasse(id) {
  if (SIEGE_BASE.test(id)) return 'base'
  if (SIEGE_HYPER.test(id)) return 'hyper'
  return 'evo'
}

function siegeDansChamp(x, z) {
  var c = SIEGE.champ
  return x >= c[0] && x <= c[2] && z >= c[1] && z <= c[3]
}

function siegeDansMurs(level, x, z) {
  var zs = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(level, x, z) : null
  return zs != null && zs.nom == 'longoni'
}

// toutes les entités du champ de bataille qui portent l'étiquette (tableau JavaScript)
function siegeEntites(ctx, tag) {
  var l = [], c = SIEGE.champ, level = ctx.server.overworld()
  try {
    level.getEntities(null, new SiegeAABB(c[0], level.getMinBuildHeight(), c[1], c[2] + 1, level.getMaxBuildHeight(), c[3] + 1)).forEach(m => {
      if (m.tags.contains(tag) && m.tags.contains(ctx.marque) && m.isAlive()) l.push(m)
    })
  } catch (e) { console.error('[Atheria siège] entités : ' + e) }
  return l
}

// sol praticable près d'un point (même règle que « La fermeture des portes »), jamais dans les murs ; null sinon
function siegeSol(level, x, z, rayon, yMax) {
  for (var essai = 0; essai < 14; essai++) {
    var px = Math.floor(x + (essai ? (Math.random() * 2 - 1) * rayon : 0)), pz = Math.floor(z + (essai ? (Math.random() * 2 - 1) * rayon : 0))
    if (siegeDansMurs(level, px, pz)) continue
    var gx = px - SIEGE.porte[0], gz = pz - SIEGE.porte[2]
    if (gx * gx + gz * gz < SIEGE.porteSansApparition * SIEGE.porteSansApparition) continue
    var y = portesSol(level, px, pz)
    if (y == null || y > (yMax || 72)) continue   // pas sur un toit
    return [px + 0.5, y, pz + 0.5]
  }
  return null
}

// fiche d'un joueur dans la soirée (créée à la demande)
function siegeFiche(d, nom) {
  if (!d.j[nom]) d.j[nom] = { k: 0, m: 0, serie: 0, serieMax: 0, perche: 0, dedans: 0, oisif: 0, vu: 0, med: [], gros: 0, sauves: 0, proj: 0, caisses: 0, nids: 0, bonus: 0, porte: 0 }
  return d.j[nom]
}

// le joueur a fait quelque chose d'utile : il compte comme présent (récompenses) et n'est plus « oisif »
function siegeActif(ctx, p) {
  var f = siegeFiche(ctx.d, p.username)
  f.oisif = 0; f.vu = ctx.secondes; f.va = ctx.d.v
  if (!ctx.inscrit(p)) ctx.inscrire(p)
  return f
}

function siegeParticipe(p) {
  if (!p || !p.isAlive() || p.isSpectator()) return false
  if (('' + p.level.dimension) !== 'minecraft:overworld') return false
  if (p.tags.contains('atheria_ouverture_retenu')) return false
  if (typeof ARRIVEE === 'object' && ARRIVEE.attente[p.username]) return false
  return true
}

// vrais joueurs de la soirée, sur le champ de bataille ou dans Longoni
function siegeJoueurs(ctx) {
  return ctx.joueurs().filter(p => !atheriaLiveFaux(p) && siegeParticipe(p) && (siegeDansChamp(p.x, p.z) || siegeDansMurs(p.level, p.x, p.z)))
}

// combien de joueurs se battent vraiment (taille des vagues) : amenés à la porte, et utiles (infecté touché ou abattu, porte
// consolidée, mission, bonus) pendant la vague en cours ou la précédente, répit compris ; 1 au moins.
// Avant le 23/12 : « utiles depuis moins de 90 s ». Les 2 minutes de répit vieillissaient tout le monde et, dès la vague 2,
// les vagues et l'Obusier étaient taillés pour 1 à 4 joueurs, même à 10 (répétition du 23/12 : « 9 créatures pour 1 joueur(s) »
// à la vague 6 avec 10 joueurs à la porte). 90 s de combat ne suffisaient pas non plus : les derniers infectés d'une vague
// sont abattus par 3 ou 4 joueurs, et la suivante était taillée pour eux seuls.
function siegeEffectif(ctx) {
  var n = 0, d = ctx.d
  Object.keys(d.j).forEach(k => { var f = d.j[k]; if (f.kit && f.va >= d.v - 1 && ctx.trouver(k)) n++ })
  return Math.max(1, n + LIVE.faux.length)
}

function siegeEnCine(p) {
  try { return (typeof CINE_PROT === 'object' && CINE_PROT.Protection.protege(p)) || (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) } catch (e) { return false }
}

function siegePoints(ctx, p, n, perche) {
  var k = Math.round(n * (ctx.d.doubleJusqua > ctx.secondes ? 2 : 1) * (perche ? 0.5 : 1))
  ctx.score(p, k)
  return k
}

function siegeMedaille(ctx, p, cle, texte) {
  var f = siegeFiche(ctx.d, p.username)
  if (f.med.indexOf(cle) >= 0) return
  f.med.push(cle)
  ctx.action(p, 'minecraft:gold_nugget', texte, 'vert')
  SIEGE_VIF.recent['m' + p.username] = Date.now() + 4500
  ctx.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:ui.toast.challenge_complete player @s ~ ~ ~ 0.5 1.2')
}

// playsound ne porte qu'à 16 x volume blocs : au-delà, le dernier nombre (volume minimal) fait entendre le son de loin,
// dans sa direction, au lieu de rien (Mika 22/12, passe finale du son)
function siegeSon(ctx, son, volume, hauteur) {
  ctx.server.runCommandSilent('execute as @a[x=' + SIEGE.champ[0] + ',y=-64,z=' + SIEGE.champ[1] + ',dx=' + (SIEGE.champ[2] - SIEGE.champ[0]) + ',dy=400,dz=' + (SIEGE.champ[3] - SIEGE.champ[1]) + '] at @s run playsound ' + son + ' hostile @s ~ ~ ~ ' + (volume || 1) + ' ' + (hauteur || 1))
}

// munitions pour l'arme du joueur (celle en main, sinon la première du sac), 9 mm par défaut
function siegeMunitions(p, chargeurs) {
  var gid = null
  try {
    var DC = Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA
    var lire = st => { if (!gid && st && !st.isEmpty() && String(st.id) == 'tacz:modern_kinetic_gun') { var cd = st.get(DC); if (cd) gid = String(cd.copyTag().getString('GunId')) } }
    lire(p.getMainHandItem())
    var inv = p.getInventory()
    for (var i = 0; i < inv.getContainerSize() && !gid; i++) lire(inv.getItem(i))
  } catch (e) { }
  var cal = 'tacz:9mm', mag = 17
  if (gid) {
    var court = gid.replace('tacz:', '')
    if (typeof EQP === 'object' && EQP.armes[court]) { cal = EQP.armes[court][1]; mag = EQP.armes[court][2] }
    else try {
      var idx = Java.loadClass('com.tacz.guns.api.TimelessAPI').getCommonGunIndex(Java.loadClass('net.minecraft.resources.ResourceLocation').parse(gid))
      if (idx.isPresent()) { var gd = idx.get().getGunData(); cal = String(gd.getAmmoId()); mag = Number(gd.getAmmoAmount()) || 17 }
    } catch (e) { }
  }
  var n = Math.max(8, Math.min(64, Math.round(mag * chargeurs)))
  p.server.runCommandSilent('give ' + p.username + ' tacz:ammo[minecraft:custom_data={AmmoId:"' + cal + '"}] ' + n)
  return n
}

function siegeAUneArme(p) {
  try {
    if (String(p.getMainHandItem().id) == 'tacz:modern_kinetic_gun') return true
    return p.inventory.count('tacz:modern_kinetic_gun') > 0
  } catch (e) { return true }
}

// ---------- téléportation et matériel ----------
function siegePlace(ctx, i) {
  var r = SIEGE.rassemblement, cols = Math.floor((r.x2 - r.x1) / 2) + 1
  var x = r.x1 + (i % cols) * 2, z = r.z[Math.floor(i / cols) % r.z.length]
  var y = portesSol(ctx.server.overworld(), x, z)
  return [x + 0.5, y == null || y > 70 ? r.y : y, z + 0.5]
}

function siegeAmener(ctx, p, raison) {
  var d = ctx.d, f = siegeFiche(d, p.username)
  var pos = siegePlace(ctx, d.places++)
  // descente propre d'un véhicule : sorti par stopRiding seul, le joueur était ramené à côté de sa voiture au tick suivant
  // par Immersive Vehicles et manquait le début ; le serveur pouvait même tomber (banc 23/12, atheria_rallye_mts.js)
  try { if (p.isPassenger()) { if (typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p); if (p.isPassenger()) p.stopRiding() } } catch (e) { }
  var loin = Math.sqrt((p.x - SIEGE.porte[0]) * (p.x - SIEGE.porte[0]) + (p.z - SIEGE.porte[2]) * (p.z - SIEGE.porte[2]))
  if (raison == 'debut' && loin > 400) {
    p.persistentData.putString('atheria_siege_retour', [p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1), Date.now()].join(' '))
  }
  if (raison != 'mort' && typeof atheriaDepannageCopier === 'function') try { atheriaDepannageCopier(p, 'attaque de Longoni') } catch (e) { }
  ctx.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + pos[0] + ' ' + pos[1] + ' ' + pos[2] + ' 0 0')
  if (typeof ARRIVEE === 'object' && ARRIVEE.attente[p.username]) { ARRIVEE.attente[p.username].x = pos[0]; ARRIVEE.attente[p.username].y = pos[1]; ARRIVEE.attente[p.username].z = pos[2] }
  if (typeof atheriaCineProteger === 'function') atheriaCineProteger(p, raison == 'mort' ? 5 : 4)
  // une mort ne compte pas comme une présence : un joueur laissé à la porte, tué en boucle par les infectés, restait
  // « présent » toute la soirée sans rien faire (relecture anti-triche 25/12)
  if (raison != 'mort') f.vu = ctx.secondes
  f.va = d.v; f.dedans = 0; f.perche = 0; f.oisif = 0
  if (!f.kit) {
    f.kit = true
    if (SIEGE.pretArme && !siegeAUneArme(p)) {
      // l'arme prêtée arrive dans la main : le soir de l'ouverture la barre du nouveau joueur est pleine (kit de départ) et
      // le « give » rangeait le pistolet au fond du sac sans rien dire (vrai client, 24/12). Ce qu'il tenait retourne au sac.
      // Sac plein : rien n'est déplacé, le pistolet tombe à ses pieds comme avant.
      // Pas de commande pour la main : lancée depuis « /siege lancer », une commande ne s'exécute qu'après le retour de
      // celle-ci, donc après le « give » de l'objet tenu, et elle l'écrasait (banc, 24/12 : un livre tenu était perdu).
      var tenu = p.getMainHandItem().copy(), arme = 'tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:glock_17",GunCurrentAmmoCount:17,atheria_pret:1b}]'
      if (tenu.isEmpty() || p.inventory.getFreeSlot() >= 0) {
        p.setMainHandItem(Item.of(arme))
        if (!tenu.isEmpty()) p.give(tenu)
      } else ctx.server.runCommandSilent('give ' + p.username + ' ' + arme + ' 1')
      ctx.server.runCommandSilent('give ' + p.username + ' tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}] 51')
      f.pret = true
    }
    ctx.server.runCommandSilent('give ' + p.username + ' atheria:trousse_soins 1')
    ctx.server.runCommandSilent('give ' + p.username + ' atheria:fusee_eclairante 2')
  }
  return pos
}

function siegeReprendrePrets(server) {
  server.players.forEach(p => server.runCommandSilent('clear ' + p.username + ' tacz:modern_kinetic_gun[minecraft:custom_data~{atheria_pret:1b}]'))
}

// ---------- gardes de la PAF ----------
function siegeGardeSnbt(ctx, poste, i, loin) {
  var tenue = typeof atheriaEqpTenue === 'function' ? atheriaEqpTenue('paf', i) : null
  // fusil d'assaut (bêta 20/12 : au pistolet, la PAF n'aidait pas assez) ; tir plus rapide et plus loin plus bas
  var main = '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:ak47",GunCurrentAmmoCount:30}}}'
  var nom = typeof atheriaPnjNom === 'function' ? atheriaPnjNom(poste[4], '#D8D2C4') : '\'{"text":"' + poste[4] + '"}\''
  var aff = typeof atheriaPnjAffichage === 'function' ? atheriaPnjAffichage('MOUSE_OVER') + ',' : ''
  var skins = typeof PNUIT === 'object' ? PNUIT.postes.map(q => q[3]) : ['garde_01_sergent']
  var skin = poste[3].indexOf('_', 6) > 0 ? poste[3] : skins[i % skins.length]
  // les infectés ne s'en prennent pas aux gardes (invulnérables, hors d'atteinte) : ils vont aux joueurs et à la porte
  return '{EasyNPCVersion:3,PersistenceRequired:1b,CustomName:' + nom + ',CustomNameVisible:0b,' + aff +
    'Tags:["ahab","atheria_live","' + ctx.marque + '","atheria_siege_garde","siege_garde_' + i + '"],' +
    'EntityAttribute:{IsAttackableByPlayers:0b,IsAttackableByMonsters:0b,IsAttackableByFactions:0b,IsInvulnerable:1b,IsKnockbackResistant:1b,IsExplosionResistant:1b,HealthRegeneration:0.0d},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/habitants/' + skin + '.png"},' +
    'HandItems:[' + main + ',{}],HandDropChances:[0.0f,0.0f],' + (tenue ? 'ArmorItems:' + tenue + ',' : '') + 'ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    'attributes:[{id:"minecraft:generic.follow_range",base:' + (loin ? 72 : 56) + '.0d},{id:"minecraft:generic.movement_speed",base:0.0d},{id:"minecraft:generic.attack_damage",base:5.0d}],' +
    'ObjectiveData:{ObjectiveDataSet:[{Type:"FLOAT",Prio:0},{Type:"GUN_ATTACK",Prio:2,SpeedModifier:1.0d,AttackInterval:' + (loin ? 30 : 22) + ',AttackRadius:' + (loin ? 64 : 44) + '.0f},{Type:"ATTACK_MONSTER",Prio:2},{Type:"LOOK_AT_PLAYER",Prio:7}]}}'
}

function siegeGardes(ctx) {
  var postes = (typeof PNUIT === 'object' ? PNUIT.postes : []).concat(SIEGE.postes)
  postes.forEach((pt, i) => {
    ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + (pt[0] + 0.5) + ' ' + pt[1] + ' ' + (pt[2] + 0.5) +
      ' summon easy_npc:humanoid run data merge entity @s ' + siegeGardeSnbt(ctx, pt, i, pt[1] > 74))
  })
  return postes.length
}

// Le mod Spore retire chaque minute les infectés « en trop » dans le monde (config/spore-startup.toml : 60 de base, 35 évolués,
// 20 hyper), les plus loin des joueurs d'abord. Pendant l'attaque c'étaient ceux de la vague qui venaient d'apparaître :
// 10 à 22 retirés sur 78 par vague au banc du 23/12, 18 sur 72 en vague 4 (« Despawned 18 mobs » dans le journal). Il ne
// part que si la vague dépasse ces plafonds, donc à 7 ou 8 joueurs et plus : la bêta du 20/12 ne l'a pas connu (aucune
// ligne « Despawned » dans ses journaux), le soir de l'ouverture le connaîtrait. La vague tient déjà son propre plafond
// (SIEGE.plafond) : ce ménage est suspendu pendant l'attaque et rendu à la fin. Rien n'est écrit dans le fichier de
// config, la valeur ne change qu'en mémoire.
// L'état est rangé dans global.atheriaRelais (créé au démarrage, il survit à /reload) : un rechargement en pleine attaque
// ne fait pas oublier qu'il faut rendre le ménage à la fin.
var SIEGE_SPORE = (global.atheriaRelais && global.atheriaRelais.siegeSpore) || { valeur: null, suspendu: false, avant: false }
if (global.atheriaRelais) global.atheriaRelais.siegeSpore = SIEGE_SPORE
function siegeSporeMenage(suspendre) {
  if (SIEGE_SPORE.suspendu == suspendre) return
  try {
    if (!SIEGE_SPORE.valeur) SIEGE_SPORE.valeur = Java.loadClass('com.Harbinger.Spore.core.SConfig').SERVER.dissableDespawnSystem
    var v = SIEGE_SPORE.valeur
    if (suspendre) { SIEGE_SPORE.avant = !!v.get(); v.set(true) } else v.set(SIEGE_SPORE.avant)
    SIEGE_SPORE.suspendu = suspendre
    console.info('[Atheria siège] ménage des infectés du mod Spore ' + (suspendre ? 'suspendu' : 'rendu'))
  } catch (e) { SIEGE_SPORE.suspendu = suspendre; console.error('[Atheria siège] ménage du mod Spore : ' + e) }
}

// ---------- créatures ----------
function siegeCreer(ctx, id, pos, tags, sansIA) {
  var level = ctx.server.overworld()
  var m = level.createEntity(id)
  if (!m) return null
  m.setPos(pos[0], pos[1], pos[2])
  m.addTag('atheria_live'); m.addTag(ctx.marque); m.addTag('atheria_siege_mob'); m.addTag('siege_' + siegeClasse(id))
  ;(tags || []).forEach(t => m.addTag(t))
  m.setPersistenceRequired()
  if (sansIA) try { m.setNoAi(true) } catch (e) { }
  m.spawn()
  return m
}

function siegeTirage(types) {
  var total = 0
  types.forEach(t => total += t[1])
  var r = Math.random() * total
  for (var i = 0; i < types.length; i++) { r -= types[i][1]; if (r <= 0) return types[i][0] }
  return types[0][0]
}

// repose une créature coincée sur un point de passage : jamais au pied de la porte, jamais sous les yeux d'un joueur
function siegeDeloger(m, but) {
  var level = m.level, gx = but[0] - SIEGE.porte[0], gz = but[1] - SIEGE.porte[2]
  if (gx * gx + gz * gz < 900) return false
  if (level.getNearestPlayer(m, 32) != null || level.getNearestPlayer(but[0], SIEGE.porte[1], but[1], 24, false) != null) return false
  var pos = siegeSol(level, but[0], but[1], 3, SIEGE.porte[1] + 2)
  if (!pos) return false
  // dans le journal du serveur : c'est ce qui dit, après une soirée, où une route accroche
  console.info('[Atheria siège] reposé sur sa route : ' + m.type + ' de ' + Math.floor(m.x) + ' ' + Math.floor(m.z) + ' à ' + pos[0] + ' ' + pos[2])
  m.teleportTo(pos[0], pos[1], pos[2])
  m.persistentData.putInt('siege_fixe', 0)
  SIEGE_VIF.deloges = (SIEGE_VIF.deloges || 0) + 1
  return true
}

// fait apparaître jusqu'à n créatures de la vague dans ses couloirs ; rend le nombre réellement apparu
function siegeLacher(ctx, vague, n, tags) {
  var level = ctx.server.overworld(), faits = 0
  for (var essai = 0; essai < n * 3 && faits < n; essai++) {
    var cle = vague.couloirs[Math.floor(Math.random() * vague.couloirs.length)], c = SIEGE.couloirs[cle]
    var pt = c.pts[Math.floor(Math.random() * c.pts.length)]
    // les points d'apparition sont entre 66 et 68 : un toit bas ou un poteau (70 à 72) passait la règle générale et
    // l'infecté y restait
    var pos = siegeSol(level, pt[0], pt[1], 7, SIEGE.porte[1] + 2)
    if (!pos) continue
    if (siegeCreer(ctx, siegeTirage(vague.types), pos, ['siege_c_' + cle].concat(tags || []))) faits++
  }
  return faits
}

// un animal sauvage du jeu de base : ni nommé, ni tenu en laisse, ni à quelqu'un
function siegeProie(c) {
  try {
    if (!c.isAnimal() || ('' + c.type).indexOf('minecraft:') != 0 || c.hasCustomName() || c.isPersistenceRequired() || c.isVehicle()) return false
    if (c.isLeashed && c.isLeashed()) return false
    return !c.nbt.contains('Owner')
  } catch (e) { return false }
}

// une créature sans cible avance vers la porte par les points de passage de son couloir
function siegeGuider(m) {
  try {
    if (m.isNoAi()) return
    var cible = m.getTarget()
    // Seul un joueur détourne un infecté de la porte. Il lâche un réfugié ou un habitant (qui ne peuvent pas mourir) ; et,
    // vu au banc le 20/12, un infecté restait sur les cochons de l'avenue et la vague ne finissait qu'au retrait des
    // traînards : au bout de 6 s sur un animal sauvage il l'achève (ce que font les infectés), puis reprend la route.
    if (cible != null && !cible.isPlayer()) {
      var n = m.persistentData.getInt('siege_distrait') + 1
      m.persistentData.putInt('siege_distrait', n)
      if (n >= 3 && siegeProie(cible)) cible.kill()
      m.setTarget(null)
    } else if (cible != null) {
      // Un joueur ne détourne un infecté de sa route que de près. Les infectés se passent leur cible : à 100 blocs de la
      // porte ils visaient déjà un défenseur, coupaient tout droit vers lui et restaient contre une clôture ou dans un
      // fossé (banc 23/12 : 9 à 14 coincés par vague 4, et le garde-fou qui partait à chaque fois).
      var lache = SIEGE.rayonCible + 8
      if (m.tags.contains('siege_boss')) return
      if (m.distanceToSqr(cible) < lache * lache) {
        // Joueur hors d'atteinte juste au-dessus (toit d'épave, conteneur, muret : deux blocs suffisent, sous la hauteur
        // « perché ») : les infectés restaient dessous sans rien faire, ni lui ni la porte ne risquaient plus rien et il
        // tirait à l'abri. Au bout de 6 s l'infecté le lâche 15 s et reprend sa route : il faut descendre défendre la porte.
        var S = SIEGE.sousJoueur, hx = cible.x - m.x, hz = cible.z - m.z, pd0 = m.persistentData, avant = pd0.getInt('siege_sous')
        // « hors d'atteinte » se lit sur les coups : un grand infecté ou un Sauteur qui le touche quand même reste sur lui
        var sous = cible.y - m.y >= S.haut && hx * hx + hz * hz <= S.rayon * S.rayon && m.tickCount - m.getLastHurtMobTimestamp() > S.appels * 40 ? avant + 1 : 0
        if (sous < S.appels) { if (sous != avant) pd0.putInt('siege_sous', sous); return }
        pd0.putInt('siege_sous', 0)
        pd0.putLong('siege_lache', m.level.getTime() + S.ticks)
      }
      m.setTarget(null)
    }
  } catch (e) { return }
  var cle = m.tags.contains('siege_c_est') ? 'est' : m.tags.contains('siege_c_ouest') ? 'ouest' : 'sud'
  var route = SIEGE.couloirs[cle].route, but = null
  // Point de passage en cours, retenu sur la créature : elle ne revient pas à un point déjà passé. Un point est passé dès
  // qu'elle est à 6 blocs de lui, ou plus près de la porte que lui (à 4 près).
  var wp = m.persistentData.getInt('siege_wp'), dPorteM = Math.abs(m.x - SIEGE.porte[0]) + Math.abs(m.z - SIEGE.porte[2])
  for (; wp < route.length; wp++) {
    var p = route[wp], dx = p[0] - m.x, dz = p[1] - m.z
    if (Math.abs(p[0] - SIEGE.porte[0]) + Math.abs(p[1] - SIEGE.porte[2]) < dPorteM - 4 && dx * dx + dz * dz > 36) { but = p; break }
  }
  m.persistentData.putInt('siege_wp', wp)
  if (!but) but = [SIEGE.porte[0], SIEGE.porte[2] + 3]
  // coincé : n'a pas quitté un rayon d'un bloc et demi en 20 s (clôture, marche, auvent trop bas). On le repose au point
  // de passage suivant de sa route plutôt que d'attendre le garde-fou. Ni le boss, ni un figurant de film, ni un passager.
  if (!m.isPassenger() && !m.tags.contains('siege_boss') && !m.tags.contains('siege_figurant')) try {
    var pd = m.persistentData, ax = m.x - pd.getDouble('siege_gx'), az = m.z - pd.getDouble('siege_gz')
    if (ax * ax + az * az >= 2.25) { pd.putDouble('siege_gx', m.x); pd.putDouble('siege_gz', m.z); pd.putInt('siege_fixe', 0) }
    else {
      var fixe = pd.getInt('siege_fixe') + 1
      pd.putInt('siege_fixe', fixe)
      if (fixe >= 10 && siegeDeloger(m, but)) return
      // Contre un obstacle que la recherche de chemin ne voit pas (une épave de voiture, une citerne), il le longe : 6 blocs
      // sur le côté de sa route, et de l'autre côté si celui-là est fermé. Pas devant la porte, où il doit rester.
      if (fixe >= 3 && m.horizontalCollision && dPorteM > SIEGE.rayonPorte + 6) {
        if (fixe == 6) pd.putInt('siege_cote', pd.getInt('siege_cote') ? 0 : 1)
        var ux = but[0] - m.x, uz = but[1] - m.z, ul = Math.sqrt(ux * ux + uz * uz) || 1, cote = pd.getInt('siege_cote') ? -6 : 6
        m.getNavigation().moveTo(m.x - uz / ul * cote, SIEGE.porte[1], m.z + ux / ul * cote, 1.05)
        return
      }
    }
  } catch (e) { }
  // jamais plus de 30 blocs d'un coup : au-delà, la recherche de chemin abandonne
  var ex = but[0] - m.x, ez = but[1] - m.z, l = Math.sqrt(ex * ex + ez * ez)
  if (l > 30) { ex = ex / l * 30; ez = ez / l * 30 }
  // loin de la porte la horde court (l'avenue fait cent blocs), près d'elle elle reprend son allure
  try { m.getNavigation().moveTo(m.x + ex, SIEGE.porte[1], m.z + ez, l > 45 ? 1.5 : 1.05) } catch (e) { }
}

function siegePorteTouchee(ctx, n) {
  var d = ctx.d, avant = d.integrite
  // une seule vague ne peut pas faire tomber la porte : au pire elle lui prend SIEGE.porteMaxParVague points (le boss n'a pas de limite)
  if (d.phase != 'boss') n = Math.min(n, Math.max(0, SIEGE.porteMaxParVague - (d.porteVague || 0)))
  if (n <= 0) return
  d.integrite = Math.max(0, d.integrite - n)
  d.porteVague = (d.porteVague || 0) + n
  ;[75, 50, 25, 10].forEach(s => {
    if (avant > s && d.integrite <= s) {
      siegeRadio(ctx, 'La porte du district cède : il lui reste ' + d.integrite + ' %. Ne les laissez pas l\'atteindre.')
      siegeSon(ctx, 'minecraft:entity.zombie.attack_iron_door', 1, 0.6)
      siegeGardesGeste(ctx, SIEGE_GESTES.coup, 0.6, 12)
    }
  })
}

// ---------- mise en scène : la barre de la porte, le haut-parleur, les gestes ----------
// Mika 12/12 : « une barre de vie directement sur la porte et son pourcentage en barre de boss », et des PNJ qui vivent
// (« c'est ce qui fait la différence entre un event basique et un qui est allé dans le détail »).
// La barre sur la porte est faite d'entités d'affichage (aucun bloc posé, aucun texte) : un fond noir, une traînée blanche qui
// montre ce qui vient d'être perdu, le plein coloré (vert, jaune, rouge) et trois crans. Le pourcentage se lit en haut de
// l'écran, dans une barre de boss (redessinée par le mod atheria_hud à partir de la 1.1.17, barre du jeu sinon).
function siegeBarreTr(l, h, e, dz) {
  return 'transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,' + dz + 'f],scale:[' + Math.max(0.001, l).toFixed(3) + 'f,' + h + 'f,' + e + 'f]}'
}
function siegeBarreBloc(pct) { return pct > 60 ? 'minecraft:lime_concrete' : pct > 30 ? 'minecraft:yellow_concrete' : 'minecraft:red_concrete' }

function siegeBarrePoser(ctx) {
  var d = ctx.d, b = SIEGE.barre, s = ctx.server, pct = Math.max(0, Math.min(100, d.integrite))
  var tags = extra => 'Tags:["atheria_live","' + ctx.marque + '","siege_barre"' + (extra ? ',"' + extra + '"' : '') + ']'
  var lum = 'brightness:{sky:15,block:15},view_range:6f,'
  s.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_barre]')
  var poser = (x, y, z, bloc, tr, extra) => s.runCommandSilent('execute in minecraft:overworld run summon block_display ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + z.toFixed(2) +
    ' {block_state:{Name:"' + bloc + '"},' + tr + ',' + lum + 'interpolation_duration:0,' + tags(extra) + '}')
  // fond : un cadre noir qui dépasse de 0,15 bloc tout autour
  poser(b.x - 0.15, b.y - 0.15, b.z, 'minecraft:black_concrete', siegeBarreTr(b.l + 0.3, b.h + 0.3, 0.06, 0))
  poser(b.x, b.y, b.z, 'minecraft:gray_concrete', siegeBarreTr(b.l, b.h, 0.07, 0.02))
  poser(b.x, b.y, b.z, 'minecraft:white_concrete', siegeBarreTr(b.l * pct / 100, b.h, 0.08, 0.04), 'siege_barre_trace')
  poser(b.x, b.y, b.z, siegeBarreBloc(pct), siegeBarreTr(b.l * pct / 100, b.h, 0.09, 0.06), 'siege_barre_plein')
  for (var k = 1; k < 4; k++) poser(b.x + b.l * k / 4 - 0.03, b.y, b.z, 'minecraft:black_concrete', siegeBarreTr(0.06, b.h, 0.1, 0.07))
  // l'emblème : une porte de fer à gauche de la barre, deux bornes aux bouts
  s.runCommandSilent('execute in minecraft:overworld run summon item_display ' + (b.x - 0.5).toFixed(2) + ' ' + (b.y + b.h / 2).toFixed(2) + ' ' + (b.z + 0.06).toFixed(2) +
    ' {item:{id:"minecraft:iron_door",count:1},' + lum + 'transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.85f,0.85f,0.3f]},' + tags() + '}')
  d.barreVue = pct; d.barreBloc = siegeBarreBloc(pct)
}

// chaque seconde : la barre suit la porte (en douceur), la barre de boss aussi ; fumée et flammes quand la porte va mal
function siegeBarreSuivre(ctx) {
  var d = ctx.d, b = SIEGE.barre, s = ctx.server, pct = Math.max(0, Math.min(100, d.integrite))
  if (d.phase == 'final') return
  if (d.barreVue == null || (ctx.secondes % 15 == 9 && siegeEntites(ctx, 'siege_barre_plein').length != 1)) siegeBarrePoser(ctx)
  if (pct != d.barreVue) {
    var baisse = pct < d.barreVue, sel = '@e[tag=' + ctx.marque + ',tag=siege_barre_plein,limit=1]', bloc = siegeBarreBloc(pct)
    var tr = siegeBarreTr(b.l * pct / 100, b.h, 0.09, 0.06), tr2 = siegeBarreTr(b.l * pct / 100, b.h, 0.08, 0.04)
    if (baisse) {
      // coup reçu : le plein blanchit un instant puis reprend sa couleur, la traînée blanche rattrape une seconde plus tard
      s.runCommandSilent('data merge entity ' + sel + ' {block_state:{Name:"minecraft:white_concrete"},' + tr + ',start_interpolation:0,interpolation_duration:5}')
      s.scheduleInTicks(4, () => s.runCommandSilent('data merge entity ' + sel + ' {block_state:{Name:"' + bloc + '"}}'))
      s.scheduleInTicks(16, () => s.runCommandSilent('data merge entity @e[tag=' + ctx.marque + ',tag=siege_barre_trace,limit=1] {' + tr2 + ',start_interpolation:0,interpolation_duration:14}'))
      var cx = b.x + b.l / 2, n = Math.min(60, 12 + (d.barreVue - pct) * 6)
      s.runCommandSilent('execute in minecraft:overworld run particle minecraft:block{block_state:"minecraft:iron_block"} ' + cx + ' 68 ' + (b.z + 0.4) + ' 3 1.6 0.2 0.2 ' + n + ' force')
      s.runCommandSilent('execute in minecraft:overworld run particle minecraft:crit ' + cx + ' 68 ' + (b.z + 0.6) + ' 3 1.4 0.3 0.4 ' + Math.round(n / 2) + ' force')
      s.runCommandSilent('execute in minecraft:overworld positioned ' + cx + ' 67 ' + b.z + ' run playsound minecraft:entity.zombie.attack_iron_door hostile @a[distance=..96] ~ ~ ~ 1.2 ' + (0.6 + Math.random() * 0.3).toFixed(2) + ' 0.15')
    } else {
      s.runCommandSilent('data merge entity ' + sel + ' {block_state:{Name:"' + bloc + '"},' + tr + ',start_interpolation:0,interpolation_duration:12}')
      s.runCommandSilent('data merge entity @e[tag=' + ctx.marque + ',tag=siege_barre_trace,limit=1] {' + tr2 + ',start_interpolation:0,interpolation_duration:12}')
      s.runCommandSilent('execute in minecraft:overworld run particle minecraft:happy_villager ' + (b.x + b.l * pct / 100) + ' ' + (b.y + 0.3) + ' ' + (b.z + 0.4) + ' 0.6 0.4 0.1 0 8 force')
    }
    d.barreVue = pct; d.barreBloc = bloc
  }
  // la porte souffre : fumée sous 50 %, flammèches sous 25 %
  if (pct < 50 && ctx.secondes % 2 == 0) s.runCommandSilent('execute in minecraft:overworld run particle minecraft:campfire_cosy_smoke ' + (b.x + Math.random() * b.l).toFixed(1) + ' 70.2 ' + (b.z + 0.3) + ' 0.3 0.1 0.1 0.01 ' + (pct < 25 ? 3 : 1) + ' force')
  if (pct < 25) s.runCommandSilent('execute in minecraft:overworld run particle minecraft:lava ' + (b.x + Math.random() * b.l).toFixed(1) + ' 69.6 ' + (b.z + 0.3) + ' 1.5 0.2 0.1 0 2 force')
  siegeBossbar(ctx, pct)
}

function siegeChrono(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60) }

// barres de boss : la porte du district (toujours), l'Obusier (dernière vague). Rien n'est renvoyé tant que rien ne change.
function siegeBossbar(ctx, pct) {
  var d = ctx.d, s = ctx.server
  var qui = '@a[x=' + SIEGE.porte[0] + ',y=66,z=' + SIEGE.porte[2] + ',distance=..700]'
  var nom = 'Porte du district · ' + Math.round(pct) + ' %'
  if (d.phase == 'pause') nom += ' · prochaine vague dans ' + siegeChrono(SIEGE.pauseSec - (ctx.secondes - d.tPhase))
  var couleur = pct > 60 ? 'green' : pct > 30 ? 'yellow' : 'red'
  var cle = nom + couleur
  if (d.bbPorte != cle) {
    if (d.bbPorte == null) { s.runCommandSilent('bossbar add atheria:siege_porte ""'); s.runCommandSilent('bossbar set atheria:siege_porte max 100'); s.runCommandSilent('bossbar set atheria:siege_porte style notched_10') }
    s.runCommandSilent('bossbar set atheria:siege_porte name ' + JSON.stringify({ text: nom }))
    s.runCommandSilent('bossbar set atheria:siege_porte color ' + couleur)
    s.runCommandSilent('bossbar set atheria:siege_porte value ' + Math.round(pct))
    d.bbPorte = cle
  }
  s.runCommandSilent('bossbar set atheria:siege_porte players ' + qui)
  var b = d.boss
  if (d.phase == 'boss' && b && !d.bossMort) {
    var max = Math.round(d.bossPv || 500), pv = Math.max(0, Math.round(b.pv == null ? max : b.pv))
    var nb = b.bouclier ? 'L\'Obusier · protégé par son escorte' + (b.escorte > 0 ? ' (' + b.escorte + ')' : '') : 'L\'Obusier · à découvert, tire'
    var cb = nb + pv
    if (d.bbBoss != cb) {
      if (d.bbBoss == null) { s.runCommandSilent('bossbar add atheria:siege_boss ""'); s.runCommandSilent('bossbar set atheria:siege_boss max ' + max); s.runCommandSilent('bossbar set atheria:siege_boss style notched_6') }
      s.runCommandSilent('bossbar set atheria:siege_boss name ' + JSON.stringify({ text: nb }))
      s.runCommandSilent('bossbar set atheria:siege_boss color ' + (b.bouclier ? 'white' : 'purple'))
      s.runCommandSilent('bossbar set atheria:siege_boss value ' + pv)
      d.bbBoss = cb
    }
    s.runCommandSilent('bossbar set atheria:siege_boss players ' + qui)
  } else if (d.bbBoss != null) { s.runCommandSilent('bossbar remove atheria:siege_boss'); d.bbBoss = null }
}

function siegeBarresRetirer(server) {
  server.runCommandSilent('bossbar remove atheria:siege_porte')
  server.runCommandSilent('bossbar remove atheria:siege_boss')
}

// Les gestes. Le mod atheria_emotes joue l'animation chez les joueurs à moins de 64 blocs ; sans lui, rien ne se passe.
// gardes : [[emote, durée en ticks (0 = jouée une fois)], ...] ; part = proportion des gardes qui bougent (1 = tous),
// chacun prend un geste différent de son voisin, avec un petit décalage pour que le mur ne bouge pas d'un bloc
function siegeGeste(ent, emote, duree, delai) {
  if (typeof atheriaEmoteJouer !== 'function' || !ent) return
  if (delai > 0) ent.server.scheduleInTicks(delai, () => { try { if (ent.isAlive()) atheriaEmoteJouer(ent, emote, duree || 0, 0) } catch (e) { } })
  else try { atheriaEmoteJouer(ent, emote, duree || 0, 0) } catch (e) { }
}
function siegeGardesGeste(ctx, liste, part, etale) {
  var gardes = siegeEntites(ctx, 'atheria_siege_garde'), dec = Math.floor(Math.random() * liste.length)
  gardes.forEach((g, i) => {
    if (part < 1 && Math.random() > part) return
    var c = liste[(i + dec) % liste.length]
    siegeGeste(g, c[0], c[1], Math.floor(Math.random() * (etale == null ? 30 : etale)))
  })
}
// podium de la victoire (atheriaSiegeFin) : la gerbe du 3e part la première, celle du 1er en dernier, au-dessus de la foule
var SIEGE_PODIUM = [
  { geste: 'victoire', forme: 'large_ball', couleurs: '16766720,16777130', n: 3 },        // or, 3 bouquets scintillants
  { geste: 'sp_salut_militaire', forme: 'star', couleurs: '12632256,16777215', n: 2 },    // argent, salut de soldat
  { geste: 'sp_grand_salut', forme: 'burst', couleurs: '13467442,9127187', n: 1 }         // bronze, grand salut
]
function siegePodiumGerbe(p, rang) {
  try {
    if (!p.isAlive()) return
    var c = SIEGE_PODIUM[rang]
    var f = '{LifeTime:' + (16 + 3 * rang) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"' + c.forme + '",colors:[I;' + c.couleurs + '],has_trail:1b' + (rang == 0 ? ',has_twinkle:1b' : '') + '}]}}}}'
    // 6 blocs au-dessus de sa tête : la gerbe éclate haut, loin des joueurs rassemblés devant la porte
    for (var i = 0; i < c.n; i++) p.server.runCommandSilent('execute at ' + p.username + ' run summon minecraft:firework_rocket ~' + ((i - (c.n - 1) / 2) * 2) + ' ~6 ~ ' + f)
    if (rang == 0) p.server.runCommandSilent('execute at ' + p.username + ' run particle minecraft:totem_of_undying ~ ~1 ~ 0.5 1 0.5 0.35 50 normal')
  } catch (e) { console.error('[Atheria siège] podium : ' + e) }
}
var SIEGE_GESTES = {
  garde: [['sp_salut_militaire', 70], ['arme_prete', 90], ['sp_montrer_devant', 60], ['sp_longue_vue', 90], ['viser_pistolet', 90], ['regarder_au_loin', 90], ['sp_garde_combat', 80]],
  alerte: [['sp_montrer_devant', 60], ['regarder_au_loin', 80], ['sp_longue_vue', 80], ['viser_pistolet', 80], ['sp_montrer_du_doigt', 60], ['arme_prete', 80]],
  combat: [['sp_recharger_pistolet', 0], ['viser_pistolet', 60], ['sp_montrer_en_bas', 0], ['sp_recharger', 0], ['sp_montrer_devant', 0]],
  repit: [['sp_recharger_pistolet', 0], ['sp_boire', 0], ['s_essuyer_le_front', 0], ['sp_fatigue', 0], ['parler_radio', 80], ['sp_faire_signe', 0], ['sp_s_etirer', 0],
    ['sp_parler_en_gesticulant', 0], ['sp_secouer_poussiere', 0], ['regarder_alentour', 100], ['sp_poings_sur_les_hanches', 0], ['sp_oui_de_la_tete', 0]],
  coup: [['sursauter', 0], ['sp_prendre_peur', 0], ['sp_montrer_en_bas', 0], ['sp_regarder_le_sol', 0]],
  victoire: [['victoire', 120], ['victoire_2', 120], ['sp_applaudir', 120], ['sp_grand_salut', 100], ['sp_content', 100], ['sp_salut_militaire', 100], ['sp_bras_tendus', 100]],
  defaite: [['desespoir', 120], ['sp_se_prendre_la_tete', 120], ['sp_resigne', 120], ['sp_triste', 120], ['sp_desespoir', 120]],
  refugieAttend: [['sp_faire_signe', 0], ['sp_bras_tendus', 60], ['sp_avoir_peur', 0], ['trembler', 60], ['sp_regarder_derriere', 0], ['avoir_peur', 0]],
  refugiePeur: [['avoir_peur', 60], ['sp_prendre_peur', 0], ['trembler', 60], ['sp_avoir_peur', 0]],
  refugieSauve: [['sp_main_sur_le_c_ur', 50], ['sp_grand_salut', 50], ['sp_content', 50], ['sp_mains_jointes_devant', 50]],
  habitantFete: [['victoire', 100], ['sp_applaudir', 120], ['sp_content', 80], ['rire', 0], ['sp_taper_dans_les_mains', 120], ['victoire_2', 100], ['sp_bras_tendus', 80]]
}

// la voix de la radio a un visage : le Sergent Ali, sur le chemin de ronde, parle au porte-voix à chaque message
function siegeRadio(ctx, texte) {
  ctx.radio(texte)
  try {
    var sergent = siegeEntites(ctx, 'siege_garde_0')[0]
    if (sergent) siegeGeste(sergent, 'porte_voix', Math.max(60, Math.min(140, Math.round(texte.length * 1.2))), 0)
  } catch (e) { }
}

// les habitants de Longoni qu'un joueur peut voir fêtent la victoire (ils sont aux abris pendant l'attaque : atheria_habitants.js)
function siegeHabitantsFete(ctx) {
  try {
    var l = SIEGE_GESTES.habitantFete, i = 0
    ctx.server.overworld().getEntities().forEach(e => {
      if (!e.tags.contains('ahab.longoni') || !e.isAlive()) return
      var c = l[i++ % l.length]
      siegeGeste(e, c[0], c[1], 20 + Math.floor(Math.random() * 60))
    })
  } catch (e) { }
}

// ---------- vagues ----------
function siegeElitesAVenir(d) {
  var n = 0
  ;(d.elites || []).forEach(e => { n += e[1] })
  return n
}

function siegeVagueDebut(ctx, v) {
  var d = ctx.d, vague = SIEGE_VAGUES[v], n = siegeEffectif(ctx)
  d.v = v; d.phase = vague.boss ? 'boss' : 'vague'; d.tPhase = ctx.secondes
  d.aLacher = vague.total[0] + vague.total[1] * n
  d.laches = 0; d.poussee = 1; d.tuesVague = 0; d.porteVague = 0; d.trainards = 0
  d.elites = vague.elites.map(e => [e[0], e[1] + Math.floor(e[2] * n / 4)])
  // le total affiché compte aussi les élites à venir et les figurants du film (ils se réveillent plus bas) : sans eux,
  // le compteur « encore N infectés » dépassait le total annoncé
  d.totalVague = d.aLacher + siegeElitesAVenir(d) + siegeEntites(ctx, 'siege_figurant').filter(m => !m.tags.contains('siege_boss') && !m.tags.contains('siege_nid')).length
  d.restants = d.totalVague
  d.mission = null; d.defi = null; d.defiFait = false; d.statut = 0
  SIEGE_VIF.invites = 0; SIEGE_VIF.phase = d.phase
  siegeCouloirsCharges(ctx, 'add')
  if (SIEGE.heures[vague.heure]) d.heureCible = SIEGE.heures[vague.heure]
  if (v == 0) ctx.banniere('danger', 'Vague 1 sur ' + SIEGE_VAGUES.length, vague.nom, vague.texte, siegeJoueurs(ctx))
  if (v == 0 && typeof atheriaDiscord === 'function') atheriaDiscord(D => D.majeur('danger', 'L\'attaque de Longoni a commencé', SIEGE_VAGUES.length + ' vagues avant l\'aube. ' + n + (n > 1 ? ' survivants défendent' : ' survivant défend') + ' la porte du district. Il est encore temps de les rejoindre.'))
  // les figurants de la cinématique se réveillent et comptent dans la vague
  ctx.server.runCommandSilent('execute as @e[tag=' + ctx.marque + ',tag=siege_figurant] run data merge entity @s {NoAI:0b}')
  ctx.server.runCommandSilent('tag @e[tag=' + ctx.marque + ',tag=siege_figurant] remove siege_figurant')
  if (SIEGE.pluie) ctx.server.runCommandSilent(vague.pluie ? 'weather rain 3000' : 'weather clear 6000')
  // la nuit est tombée : la PAF éclaire le champ de bataille (une seule fois, les fusées tiennent jusqu'au matin)
  if (v >= 2 && !d.fuseesTirees) { d.fuseesTirees = true; siegeFuseesTirer(ctx) }
  if (vague.mission) siegeMissionDebut(ctx, vague.mission)
  if (vague.boss) siegeBossDebut(ctx)
  siegeGardesGeste(ctx, SIEGE_GESTES.alerte, 0.7, 40)
  console.info('[Atheria siège] vague ' + (v + 1) + ' « ' + vague.nom + ' » : ' + d.aLacher + ' créatures pour ' + n + ' joueur(s)')
}

// Une vague arrive en plusieurs poussées (vague.poussees : secondes depuis son début), à parts égales. Tant qu'une poussée
// n'est pas partie, sa part attend : la vague ne peut pas finir avant la dernière, et sa durée ne dépend plus du nombre de
// joueurs ni de leur adresse au tir (Mika 23/12 : un évènement de 30 minutes ; au banc, une vague durait 1 min 44 à 2 min 15).
// Rend ce qui peut encore sortir maintenant.
function siegePousseePermis(ctx, vague, t) {
  var d = ctx.d, P = vague.poussees
  if (!P || P.length < 2) return d.aLacher
  var parties = 0
  for (var i = 0; i < P.length; i++) if (t >= P[i]) parties++
  if (parties > (d.poussee || 1)) {
    d.poussee = parties
    siegeRadio(ctx, parties < P.length ? 'Ils reviennent : ' + parties + 'e poussée sur ' + P.length + '.' : 'Ils reviennent : dernière poussée de la vague.')
    siegeSon(ctx, 'minecraft:event.raid.horn', 0.5, 0.9)
  }
  // « || 0 » : une vague commencée avant la pose de ce script n'a pas encore de compte des sorties
  var sortis = d.laches || 0
  return Math.ceil((d.aLacher + sortis) * parties / P.length) - sortis
}

// Infectés vivants en même temps. Jusqu'à 12 joueurs : 26 + 5 par joueur, 70 au plus. Au-delà, 3 de plus par joueur
// (130 au plus) : à 25 joueurs, 70 vivants faisaient attendre la vague derrière son plafond (banc 23/12 : vague 3 en
// 4 min 11, à 1 minute du garde-fou) et ne laissaient que 3 infectés par joueur.
function siegePlafond(n) {
  var P = SIEGE.plafond
  return Math.min(P.base + P.parJoueur * n, Math.min(P.grandMax, P.max + P.grand * Math.max(0, n - 12)))
}

function siegeVagueTick(ctx) {
  var d = ctx.d, vague = SIEGE_VAGUES[d.v], t = ctx.secondes - d.tPhase
  var mobs = siegeEntites(ctx, 'atheria_siege_mob')
  var n = siegeEffectif(ctx)
  var plafond = siegePlafond(n)
  // ce qui reste à venir, relevé AVANT les apparitions de cette seconde : la liste `mobs` ne les contient pas encore,
  // et le compteur « encore N infectés » plongeait d'un paquet pendant une seconde toutes les 4 secondes
  var aVenir = d.aLacher + siegeElitesAVenir(d)
  // apparitions par paquets, toutes les 4 secondes, dans la limite des poussées déjà parties
  var permis = siegePousseePermis(ctx, vague, t)
  if (t % 4 == 1 && d.aLacher > 0 && permis > 0 && mobs.length < plafond) {
    var k = siegeLacher(ctx, vague, Math.min(d.aLacher, permis, 4 + n, plafond - mobs.length))
    d.aLacher -= k; d.laches = (d.laches || 0) + k
  }
  // élites : une par une, après le premier tiers
  if (d.elites.length && t > 20 && t % 15 == 5) {
    var e = d.elites[0], c = SIEGE.couloirs[vague.couloirs[0]]
    var pos = siegeSol(ctx.server.overworld(), c.pts[0][0], c.pts[0][1], 5)
    if (pos && siegeCreer(ctx, e[0], pos, ['siege_c_' + vague.couloirs[0], 'siege_elite'])) {
      e[1]--
      if (e[1] <= 0) d.elites.shift()
      ctx.server.runCommandSilent('effect give @e[tag=' + ctx.marque + ',tag=siege_elite] minecraft:glowing 600 0 true')
      siegeSon(ctx, 'minecraft:entity.ravager.roar', 1.2, 0.6)
    }
  }
  // la porte
  var restants = 0
  mobs.forEach(m => {
    if (m.tags.contains('siege_nid') || m.tags.contains('siege_boss')) return
    restants++
    var dx = m.x - SIEGE.porte[0], dz = m.z - SIEGE.porte[2]
    if (dx * dx + dz * dz <= SIEGE.rayonPorte * SIEGE.rayonPorte) {
      siegePorteTouchee(ctx, SIEGE.degatPorte[m.tags.contains('siege_hyper') ? 'hyper' : m.tags.contains('siege_evo') ? 'evo' : 'base'])
      m.discard()
      restants--
      return
    }
    if (t % 2 == 0) siegeGuider(m)
  })
  if (d.mission) siegeMissionTick(ctx, mobs)
  if (d.phase == 'boss') siegeBossTick(ctx, mobs)
  // sur le mur, entre deux tirs : on recharge, on montre une cible
  if (t % 9 == 4) siegeGardesGeste(ctx, SIEGE_GESTES.combat, 0.25, 60)
  siegeDefiTick(ctx, t)
  d.restants = restants + aVenir
  // traînards : quand il n'en reste presque plus, on les montre, puis on les retire s'ils sont coincés
  // (3 au moins, ou le dixième de la vague : à 8 joueurs, 4 coincés tenaient la vague jusqu'au garde-fou)
  if (d.aLacher <= 0 && restants > 0 && restants <= Math.max(3, Math.ceil(d.totalVague / 10)) && d.phase == 'vague' && !(d.mission && d.mission.cle == 'nids' && siegeMissionBloque(ctx))) {
    d.trainards++
    if (d.trainards == 12) ctx.server.runCommandSilent('effect give @e[tag=' + ctx.marque + ',tag=atheria_siege_mob,tag=!siege_nid] minecraft:glowing 120 0 true')
    if (d.trainards == SIEGE.trainardsSec) console.info('[Atheria siège] vague ' + (d.v + 1) + ' : ' + restants + ' traînard(s) retiré(s)')
    if (d.trainards >= SIEGE.trainardsSec) mobs.forEach(m => { if (!m.tags.contains('siege_nid')) m.discard() })
  } else d.trainards = 0
  // le boss vient de tomber (ou la porte) : le film de fin est lancé, la vague n'a plus rien à décider
  if (d.phase == 'final') return
  if (d.integrite <= 0) { siegeFinDebut(ctx, false); return }
  if (d.phase != 'vague') return
  var finie = d.aLacher <= 0 && d.elites.length == 0 && restants == 0 && !siegeMissionBloque(ctx)
  if (finie || t >= SIEGE.vagueMaxSec) siegeVagueFin(ctx, mobs, !finie)
}

function siegeVagueFin(ctx, mobs, forcee) {
  var d = ctx.d, vague = SIEGE_VAGUES[d.v]
  mobs.forEach(m => { if (!m.tags.contains('siege_nid')) m.discard() })
  siegeMissionFin(ctx)
  d.restants = 0; d.phase = 'pause'; d.tPhase = ctx.secondes; SIEGE_VIF.phase = 'pause'; d.faits = {}
  siegeChampVider(ctx)
  if (d.porteVague == 0) {
    // défi commun : personne n'a touché la porte
    siegeJoueurs(ctx).forEach(p => { if (ctx.inscrit(p)) siegePoints(ctx, p, 40) })
    siegeRadio(ctx, 'Vague repoussée. Aucun infecté n\'a touché la porte : 40 points pour chaque défenseur. 2 minutes de répit.')
  } else siegeRadio(ctx, 'Vague repoussée. La porte du district tient à ' + d.integrite + ' %. 2 minutes de répit.')
  siegeGardesGeste(ctx, SIEGE_GESTES.repit, 0.6, 60)
  d.repare = 0; d.repareProg = 0
  siegeSon(ctx, 'minecraft:entity.player.levelup', 0.7, 0.8)
  if (typeof atheriaLiveMusique === 'function') atheriaLiveMusique(ctx.server, ctx.etat, 'siege_repit', SIEGE.pauseSec - 6)   // 6 : la corne sonne à 6 s de la fin du répit
  // la corne part du tick du serveur, calée sur l'horloge comme la musique du joueur (la chute du morceau tombe dessus)
  SIEGE_VIF.corne = Date.now() + (SIEGE.pauseSec - 6) * 1000
  console.info('[Atheria siège] vague ' + (d.v + 1) + ' finie' + (forcee ? ' (temps dépassé)' : '') + ', porte ' + d.integrite + ' %' + (SIEGE_VIF.deloges ? ', ' + SIEGE_VIF.deloges + ' infecté(s) reposé(s) sur leur route' : ''))
  SIEGE_VIF.deloges = 0
}

// le répit entre deux vagues (2 minutes) : ravitaillement, classement, la porte à consolider, puis la vague suivante.
// Une chose à la fois : le compte à rebours se lit dans la barre de boss de la porte, pas dans une ligne de plus.
function siegePauseTick(ctx) {
  var d = ctx.d, t = ctx.secondes - d.tPhase, R = SIEGE.reparation, reste = SIEGE.pauseSec - t
  var joueurs = siegeJoueurs(ctx).filter(p => !siegeEnCine(p))
  // chaque étape du répit se joue une seule fois, dès que son heure est passée : le compteur de secondes suit l'horloge,
  // il saute une valeur quand le serveur rame et donne 2 fois la même quand il rattrape son retard (banc, 24/12 : à-coups de 950 ms toutes les 3 s)
  var faits = d.faits || (d.faits = {})
  var etape = (cle, due) => due && !faits[cle] ? (faits[cle] = 1) : 0
  if (etape('ravito', t >= 6)) {
    joueurs.forEach(p => {
      if (!ctx.inscrit(p)) return
      siegeMunitions(p, 2)
      try { p.heal(8) } catch (e) { }
      ctx.action(p, 'minecraft:gunpowder', 'Ravitaillement de la PAF : munitions et soins.', 'vert')
    })
    siegeGardesGeste(ctx, [['sp_faire_signe', 0], ['sp_oui_de_la_tete', 0]], 0.4, 30)
  }
  if (etape('classement', t >= 14)) {
    var cl = siegeClassement(ctx)
    if (cl.length) siegeRadio(ctx, 'Classement : ' + cl.slice(0, 3).map((x, i) => (i + 1) + '. ' + x[0] + ' (' + x[1] + ')').join(', ') + '.')
  }
  if (etape('rang', t >= 22)) {
    var cl2 = siegeClassement(ctx)
    joueurs.forEach(p => {
      var rang = -1
      cl2.forEach((x, i) => { if (x[0] == p.username) rang = i })
      if (rang >= 0) ctx.action(p, 'minecraft:gold_nugget', 'Tu es ' + (rang + 1) + (rang ? 'e' : 'er') + ' avec ' + cl2[rang][1] + ' points et ' + siegeFiche(d, p.username).k + ' infectés abattus.', 'ambre')
    })
  }
  // la porte se consolide : ceux qui restent à son pied aident les soudeurs de la PAF
  if (etape('porte', t >= 32)) {
    if (d.integrite < SIEGE.integrite) {
      ctx.banniere('fin', 'Répit', 'Consolider la porte', 'Les soudeurs de la PAF réparent la porte du district. Reste à son pied pour les aider : elle peut regagner ' + R.max + ' %.', joueurs)
      joueurs.forEach(p => { SIEGE_VIF.recent[p.username] = Date.now() + 9000 })
    } else siegeRadio(ctx, 'La porte du district est intacte. Soufflez, rechargez, soignez-vous.')
  }
  if (t > 40 && reste > 10 && d.integrite < SIEGE.integrite && (d.repare || 0) < R.max) {
    var la = joueurs.filter(p => { var dx = p.x - SIEGE.porte[0], dz = p.z - SIEGE.porte[2]; return dx * dx + dz * dz <= R.rayon * R.rayon && p.y <= SIEGE.yPerche })
    if (la.length) {
      d.repareProg = (d.repareProg || 0) + Math.min(2, la.length)   // à deux on va deux fois plus vite, pas plus
      var b = SIEGE.barre
      if (t % 2 == 0) {
        ctx.server.runCommandSilent('execute in minecraft:overworld run particle minecraft:electric_spark ' + (b.x + Math.random() * b.l).toFixed(1) + ' ' + (66.5 + Math.random() * 3).toFixed(1) + ' ' + (b.z + 0.3) + ' 0.3 0.3 0.1 0.6 14 force')
        ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + (b.x + b.l / 2) + ' 67 ' + b.z + ' run playsound minecraft:block.anvil.use block @a[distance=..24] ~ ~ ~ 0.5 ' + (1.2 + Math.random() * 0.5).toFixed(2))
      }
      var gagne = d.repareProg >= R.pasSec
      if (gagne) { d.repareProg = 0; d.repare = (d.repare || 0) + 1; d.integrite = Math.min(SIEGE.integrite, d.integrite + 1) }
      la.forEach(p => {
        siegeActif(ctx, p)
        if (gagne) siegePoints(ctx, p, R.points)
        if (gagne || t % 2 == 0) ctx.action(p, 'minecraft:anvil', 'Tu aides à consolider la porte : ' + Math.round(d.integrite) + ' %.', 'vert', gagne ? 1 : d.repareProg / R.pasSec)
      })
      if (gagne && ((d.repare || 0) >= R.max || d.integrite >= SIEGE.integrite))
        siegeRadio(ctx, d.integrite >= SIEGE.integrite ? 'La porte du district est comme neuve. Merci à ceux qui ont aidé.' : 'Les soudeurs ont fait ce qu\'ils pouvaient : la porte remonte à ' + Math.round(d.integrite) + ' %.')
    }
  }
  // sur le mur, on souffle
  if (t % 7 == 3) siegeGardesGeste(ctx, SIEGE_GESTES.repit, 0.3, 60)
  if (etape('trente', reste <= 30)) siegeRadio(ctx, '30 secondes. Reprenez vos positions devant la porte.')
  if (etape('corne', reste <= 6)) {
    // la corne est sonnée par le tick (plus bas) ; ici seulement si un /reload en plein répit a fait oublier son heure
    if (SIEGE_VIF.corne == null) siegeSon(ctx, 'minecraft:event.raid.horn', 0.8, 0.7)
    siegeGardesGeste(ctx, SIEGE_GESTES.alerte, 0.8, 30)
  }
  if (t >= SIEGE.pauseSec) {
    if (d.v + 1 >= SIEGE_VAGUES.length) siegeFinDebut(ctx, true)
    else siegePresentation(ctx, d.v + 1)
  }
}

function siegeClassement(ctx) {
  var e = ctx.etat
  return Object.keys(e.scores).map(k => [k, e.scores[k]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])
}

// présentation d'une vague : sa vedette apparaît figée sur la RN1, cinématique pour tous, puis la vague part
function siegePresentation(ctx, v) {
  var d = ctx.d, vague = SIEGE_VAGUES[v], level = ctx.server.overworld()
  d.v = v; d.phase = 'presentation'; d.tPhase = ctx.secondes
  var h = SIEGE.heures[vague.heure]
  if (h) d.heureCible = h
  var uuid = null, duree = 8, cible = null
  if (vague.boss) {
    var pb = siegeSol(level, 2489, -2872, 3) || [2489.5, 66, -2871.5]
    var boss = siegeCreer(ctx, SIEGE.boss, pb, ['siege_boss', 'siege_bouclier', 'siege_figurant', 'siege_c_sud'], true)
    if (boss) {
      uuid = String(boss.uuid); cible = pb
      siegeBossVuDeLoin(ctx, boss)
      // 1024 = le plus de points de vie que le jeu accepte : au-delà (6 joueurs et plus), la barre démarrait à 61 % et la
      // deuxième escorte arrivait dès la chute de la première, sans que l'Obusier ait été touché (banc 23/12)
      // Ce qui dépasse est rendu autrement : chaque coup de joueur porte d'autant moins (d.bossCoup, voir les dégâts plus bas).
      // Sans cela l'Obusier avait la même vie à 25 joueurs qu'à 5 et tombait en 1 minute (banc 23/12, 25 tireurs).
      var n = siegeEffectif(ctx), voulu = 500 + 130 * (n - 1), pv = Math.min(1024, voulu)
      d.bossPv = pv; d.bossCoup = pv / voulu
      ctx.server.runCommandSilent('data merge entity ' + uuid + ' {Rotation:[180f,0f],attributes:[{id:"minecraft:generic.max_health",base:' + pv + '.0d}],Health:' + pv + '.0f}')
    }
    duree = 11
  } else if (vague.vedette) {
    for (var i = 0; i < 3 && vague.cle != 'nids'; i++) {
      // la vedette devant, deux autres derrière elle (au sud) : la caméra arrive par le nord, rien ne lui cache la vedette
      var pos = siegeSol(level, 2489 + [0, -3.5, 3.5][i], -2893 + (i ? 4 : 0), 1)
      if (!pos) continue
      var m = siegeCreer(ctx, i == 0 ? vague.vedette : siegeTirage(vague.types.slice(0, 2)), pos, ['siege_figurant', 'siege_c_sud'], true)
      if (m) { ctx.server.runCommandSilent('data merge entity ' + m.uuid + ' {Rotation:[180f,0f]}'); if (!uuid) { uuid = String(m.uuid); cible = pos } }
    }
    if (vague.cle == 'nids') { uuid = siegeNidsPoser(ctx); if (d.nids && d.nids.length) cible = [d.nids[0].x, d.nids[0].y, d.nids[0].z] }
  }
  // de nuit, une fusée éclairante devant la vedette : on la voit
  if (v >= 2 && !vague.boss && cible) siegeFusee(ctx, cible[0] + 1.5, cible[2] - 3, 60)
  // l'Obusier aussi (Mika 19/12) : les premières lueurs ne suffisent pas, encore moins avec le shader. Deux fusées devant
  // lui, côté porte, pour tout le combat (il ne quitte pas sa place).
  if (vague.boss && cible) { siegeFusee(ctx, cible[0] - 5, cible[2] - 6, 900); siegeFusee(ctx, cible[0] + 5, cible[2] - 6, 900) }
  d.vedette = uuid
  var lance = 0
  if (typeof siegeCineVague === 'function') siegeJoueurs(ctx).forEach(p => { if (siegeCineVague(ctx, p, v, uuid, cible, duree)) lance++ })
  d.finPresentation = ctx.secondes + (lance ? duree + 3 : 3)
  if (!lance) ctx.banniere('danger', 'Vague ' + (v + 1) + ' sur ' + SIEGE_VAGUES.length, vague.nom, vague.texte, siegeJoueurs(ctx))
  if (typeof atheriaLiveMusique === 'function') atheriaLiveMusique(ctx.server, ctx.etat, vague.boss ? 'siege_boss' : 'siege_vagues')
  siegeGardesGeste(ctx, SIEGE_GESTES.alerte, 1, 40)
}

// ---------- défi éclair (une fois par vague, annoncé à tous) ----------
function siegeDefiTick(ctx, t) {
  var d = ctx.d
  if (d.phase != 'vague') return
  // « t >= 45 » et non « t == 45 » : une seconde peut être sautée, le défi ne doit pas sauter avec elle
  if (!d.defi && !d.defiFait && t >= 45 && d.v != 4) {
    // Le but suit le rythme des apparitions : une poussée entière (le quart de la vague). L'ancien but (8 + 4 par joueur,
    // la moitié de la vague) supposait toute la vague sortie d'un coup : avec les poussées il était manqué à chaque vague
    // (banc 23/12, 5 tireurs : 21, 16, 9 et 9 abattus pour 28, 24, 24 et 28 demandés).
    var n = siegeEffectif(ctx), P = SIEGE_VAGUES[d.v].poussees
    d.defi = { but: P ? Math.ceil((d.aLacher + (d.laches || 0)) / P.length) : 8 + 4 * n, fait: 0, fin: ctx.secondes + 50 }
    d.defiFait = true
    siegeRadio(ctx, 'Défi de la PAF : ' + d.defi.but + ' infectés abattus en 50 secondes. À la clé : points doublés.')
    return
  }
  if (!d.defi) return
  if (d.defi.fait >= d.defi.but) {
    d.doubleJusqua = ctx.secondes + 30
    siegeJoueurs(ctx).forEach(p => ctx.action(p, 'minecraft:gold_ingot', 'Défi réussi : points doublés pendant 30 secondes.', 'vert'))
    siegeSon(ctx, 'minecraft:ui.toast.challenge_complete', 0.6, 1)
    d.defi = null
  } else if (ctx.secondes >= d.defi.fin) {
    siegeJoueurs(ctx).forEach(p => ctx.action(p, 'minecraft:clock', 'Défi manqué : ' + d.defi.fait + ' sur ' + d.defi.but + '.', 'ambre'))
    d.defi = null
  }
}

// ---------- bonus lâchés par les infectés ----------
function siegeBonusLacher(ctx, x, y, z, force) {
  var d = ctx.d
  d.sansBonus = (d.sansBonus || 0) + 1
  if (!force) {
    if (ctx.secondes - (d.dernierBonus || -99) < SIEGE.bonusEcartSec) return
    if (Math.random() > SIEGE.bonusChance && d.sansBonus < SIEGE.bonusGaranti) return
  }
  if (!siegeDansChamp(x, z) || siegeDansMurs(ctx.server.overworld(), x, z)) return
  var types = Object.keys(SIEGE.bonus).map(k => [k, SIEGE.bonus[k].poids])
  // la porte intacte n'a pas besoin de réparation
  if (d.integrite >= 95) types = types.filter(t => t[0] != 'reparation')
  var cle = typeof force === 'string' ? force : siegeTirage(types), b = SIEGE.bonus[cle]
  d.sansBonus = 0; d.dernierBonus = ctx.secondes
  d.bonus.push({ c: cle, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, z: Math.round(z * 10) / 10, fin: ctx.secondes + SIEGE.bonusDureeSec })
  ctx.server.runCommandSilent('execute in minecraft:overworld run summon item_display ' + x.toFixed(2) + ' ' + (y + 1.0).toFixed(2) + ' ' + z.toFixed(2) +
    ' {item:{id:"' + b.icone + '",count:1},billboard:"center",Glowing:1b,glow_color_override:16763904,brightness:{sky:15,block:15},' +
    'transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[0.9f,0.9f,0.9f]},Tags:["atheria_live","' + ctx.marque + '","atheria_siege_bonus"]}')
  ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + z.toFixed(2) + ' run playsound minecraft:block.note_block.chime player @a[distance=..40] ~ ~ ~ 1.5 1.4 0.2')
}

function siegeBonusPrendre(ctx, b, p) {
  var d = ctx.d, def = SIEGE.bonus[b.c], joueurs = siegeJoueurs(ctx)
  var f = siegeActif(ctx, p)
  f.bonus++
  siegePoints(ctx, p, SIEGE.points.bonus)
  if (f.bonus == 3) siegeMedaille(ctx, p, 'ramasseur', 'Médaille « Ramasseur » : 3 bonus trouvés.')
  if (b.c == 'munitions') joueurs.forEach(q => siegeMunitions(q, 2))
  if (b.c == 'soins') joueurs.forEach(q => { try { q.heal(12); q.potionEffects.add('minecraft:regeneration', 160, 1, false, false) } catch (e) { } })
  if (b.c == 'double') d.doubleJusqua = ctx.secondes + 30
  if (b.c == 'mortel') d.mortelJusqua = ctx.secondes + 20
  if (b.c == 'mortier') siegeMortier(ctx, p.username)
  if (b.c == 'reparation') d.integrite = Math.min(SIEGE.integrite, d.integrite + 12)
  joueurs.forEach(q => ctx.action(q, def.icone, (q.username == p.username ? 'Bonus : ' : p.username + ' a trouvé : ') + def.nom + '.', 'vert'))
  ctx.server.runCommandSilent('execute as @a[tag=!atheria_muet] at @s if entity @s[x=' + (b.x - 60) + ',y=0,z=' + (b.z - 60) + ',dx=120,dy=300,dz=120] run playsound minecraft:entity.player.levelup player @s ~ ~ ~ 0.6 1.3')
}

function siegeBonusRetirer(ctx, b) {
  ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + b.x + ' ' + (b.y + 1) + ' ' + b.z + ' run kill @e[type=minecraft:item_display,tag=atheria_siege_bonus,distance=..1.2]')
}

// frappe de mortier de la PAF : jusqu'à quatre obus sur les groupes d'infectés les plus serrés. Aucune explosion
// réelle (rien ne peut casser) : dégâts donnés par commande, au nom du joueur qui l'a déclenchée.
function siegeMortier(ctx, auteur) {
  var mobs = siegeEntites(ctx, 'atheria_siege_mob').filter(m => !m.tags.contains('siege_nid'))
  var cibles = []
  mobs.map(m => [m, mobs.filter(o => (o.x - m.x) * (o.x - m.x) + (o.z - m.z) * (o.z - m.z) < 49).length]).sort((a, b) => b[1] - a[1]).forEach(x => {
    if (cibles.length >= 4) return
    if (cibles.some(c => (c[0] - x[0].x) * (c[0] - x[0].x) + (c[2] - x[0].z) * (c[2] - x[0].z) < 64)) return
    cibles.push([x[0].x, x[0].y, x[0].z])
  })
  var server = ctx.server
  siegeSon(ctx, 'minecraft:entity.firework_rocket.launch', 2, 0.5)
  cibles.forEach((c, i) => server.scheduleInTicks(30 + i * 9, () => {
    var pos = c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ' ' + c[2].toFixed(1)
    server.runCommandSilent('execute in minecraft:overworld positioned ' + pos + ' run particle minecraft:explosion_emitter ~ ~1 ~ 1.5 0.5 1.5 0 3 force')
    server.runCommandSilent('execute in minecraft:overworld positioned ' + pos + ' run particle minecraft:flash ~ ~2 ~ 0 0 0 0 1 force')
    server.runCommandSilent('execute in minecraft:overworld positioned ' + pos + ' run playsound minecraft:entity.generic.explode hostile @a[distance=..96] ~ ~ ~ 4 0.7 0.25')
    var par = server.playerList.getPlayerByName(auteur) ? ' by ' + auteur : ''
    server.runCommandSilent('execute in minecraft:overworld positioned ' + pos + ' as @e[tag=atheria_siege_mob,tag=!siege_nid,distance=..6.5] run damage @s 70 minecraft:explosion' + par)
  }))
  return cibles.length
}

// ---------- déroulé ----------
// ---------- fusées éclairantes de la PAF ----------
// Même mécanique que la fusée des joueurs (atheria_fusee.js) : un bloc de lumière invisible posé dans de l'air, une fumée rouge,
// et la liste du serveur qui le retire à son heure même après un redémarrage. Rien d'autre n'est posé, rien n'est remplacé.
function siegeFusee(ctx, x, z, sec, sansFumee) {
  try {
    if (typeof fuseeListe !== 'function') return false
    var level = ctx.server.overworld(), pos = siegeSol(level, x, z, 2)
    // siegeSol refuse tout point à moins de 30 blocs de la porte (règle des apparitions du 20/12) : depuis, les 2 fusées
    // de la porte n'étaient plus tirées (13 sur 15). Une fusée n'est pas une apparition : là, on prend le sol du point même.
    if (!pos) { var ys = portesSol(level, Math.floor(x), Math.floor(z)); if (ys != null && ys <= 72) pos = [Math.floor(x) + 0.5, ys, Math.floor(z) + 0.5] }
    if (!pos) return false
    var bx = Math.floor(pos[0]), by = Math.floor(pos[1]), bz = Math.floor(pos[2]), b = level.getBlock(bx, by, bz)
    if (('' + b.id) != 'minecraft:air') { by++; b = level.getBlock(bx, by, bz) }
    if (('' + b.id) != 'minecraft:air') return false
    b.set('minecraft:light', { level: '15' })
    var l = fuseeListe(ctx.server)
    // sixième champ : une lumière sans fumée rouge (projecteur rallumé) ; atheria_fusee.js ne lui met pas de particules
    l.push(sansFumee ? ['minecraft:overworld', bx, by, bz, Date.now() + sec * 1000, 'p'] : ['minecraft:overworld', bx, by, bz, Date.now() + sec * 1000])
    fuseeGarder(ctx.server, l)
    ctx.d.fusees = ctx.d.fusees || []
    ctx.d.fusees.push(bx + ',' + by + ',' + bz)
    if (!sansFumee) ctx.server.runCommandSilent('execute in minecraft:overworld run particle minecraft:firework ' + (bx + 0.5) + ' ' + (by + 1) + ' ' + (bz + 0.5) + ' 0.2 1.5 0.2 0.05 30 force')
    return true
  } catch (e) { console.error('[Atheria siège] fusée : ' + e); return false }
}

function siegeFuseesTirer(ctx) {
  var n = 0
  SIEGE.fusees.forEach(f => { if (siegeFusee(ctx, f[0], f[1], 45 * 60)) n++ })
  if (n) {
    siegeSon(ctx, 'minecraft:entity.firework_rocket.launch', 1.2, 0.6)
    ctx.server.scheduleInTicks(12, () => siegeSon(ctx, 'minecraft:entity.firework_rocket.twinkle_far', 1, 0.8))
  }
  console.info('[Atheria siège] ' + n + ' fusées éclairantes tirées')
  return n
}

// à la fin (victoire, défaite, arrêt) : nos fusées s'éteignent tout de suite, les fusées des joueurs ne sont pas touchées
function siegeFuseesEteindre(server, d) {
  try {
    if (typeof fuseeListe !== 'function' || !d.fusees || !d.fusees.length) return
    var level = server.overworld(), miennes = {}
    d.fusees.forEach(k => miennes[k] = true)
    var reste = []
    fuseeListe(server).forEach(e => {
      var k = e[1] + ',' + e[2] + ',' + e[3]
      if (('' + e[0]) != 'minecraft:overworld' || !miennes[k]) { reste.push(e); return }
      var x = Number(e[1]), y = Number(e[2]), z = Number(e[3])
      // tronçon pas chargé : on la laisse dans la liste, échue ; la fusée des joueurs la retirera au prochain passage
      if (!level.hasChunk(x >> 4, z >> 4)) { e[4] = 0; reste.push(e); return }
      var b = level.getBlock(x, y, z)
      if (('' + b.id) == 'minecraft:light') b.set('minecraft:air')
    })
    fuseeGarder(server, reste)
    d.fusees = []
  } catch (e) { console.error('[Atheria siège] extinction des fusées : ' + e) }
}

// Le champ de bataille reste actif pendant toute l'attaque, même loin des joueurs : sans cela une créature apparue à plus de
// 5 ou 6 tronçons du joueur le plus proche (distance de simulation du serveur) reste figée et la vague n'avance pas.
// Rien n'est changé sur la carte : on demande seulement au serveur de garder ces tronçons en mémoire, et on le rend à la fin.
// Les tronçons déjà gardés par autre chose avant l'attaque ne sont pas touchés.
function siegeForcer(server, oui) {
  var level = server.overworld(), m = siegeMeta(server)
  try {
    if (oui) {
      var CP = Java.loadClass('net.minecraft.world.level.ChunkPos'), deja = {}, faits = []
      var it = level.getForcedChunks().iterator()
      while (it.hasNext()) { var l = it.nextLong(); deja[CP.getX(l) + ',' + CP.getZ(l)] = true }
      for (var cx = SIEGE.champ[0] >> 4; cx <= SIEGE.champ[2] >> 4; cx++) for (var cz = SIEGE.champ[1] >> 4; cz <= SIEGE.champ[3] >> 4; cz++) {
        if (deja[cx + ',' + cz]) continue
        level.setChunkForced(cx, cz, true)
        faits.push(cx + ',' + cz)
      }
      m.forces = (m.forces || []).concat(faits)
    } else {
      (m.forces || []).forEach(t => { var a = ('' + t).split(','); level.setChunkForced(Number(a[0]), Number(a[1]), false) })
      m.forces = []
    }
    siegeMetaEcrire(server, m)
  } catch (e) { console.error('[Atheria siège] tronçons gardés actifs : ' + e) }
}

// ── La carte est figée : photo du champ de bataille au début, remise en état à la fin ──
// Le mod Spore abîme la carte sans passer par les règles du jeu (une Brute arrache le bloc sous ses pieds, un Ogre aussi,
// l'acide des Cracheurs se pose au sol...). La protection des zones en arrête la plupart, ceci est le filet : au lancement,
// l'état de tous les blocs du champ de bataille (y 48 à 95) est gardé dans les données du serveur ; au nettoyage, tout bloc
// qui n'est plus le même est remis. La photo survit à un /reload et à un redémarrage, et n'est jamais reprise tant
// qu'une ancienne n'a pas été rendue. Ne sont pas touchés : les torches et sacs de couchage posés par les joueurs, les
// simples changements d'état (porte ouverte, culture qui pousse), et tout ce qui est hors d'une zone protégée.
var SIEGE_CARTE = { codec: null, yBas: 48, yHaut: 95, cle: 'atheria_siege_carte' }
function siegeCarteCodec() {
  if (SIEGE_CARTE.codec) return SIEGE_CARTE.codec
  var PC = Java.loadClass('net.minecraft.world.level.chunk.PalettedContainer')
  var Strategie = Java.loadClass('net.minecraft.world.level.chunk.PalettedContainer$Strategy')
  var Bloc = Java.loadClass('net.minecraft.world.level.block.Block')
  var Etat = Java.loadClass('net.minecraft.world.level.block.state.BlockState')
  var Blocs = Java.loadClass('net.minecraft.world.level.block.Blocks')
  SIEGE_CARTE.ops = Java.loadClass('net.minecraft.nbt.NbtOps').INSTANCE
  SIEGE_CARTE.Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  SIEGE_CARTE.Pos = Java.loadClass('net.minecraft.core.BlockPos')
  SIEGE_CARTE.codec = PC.codecRW(Bloc.BLOCK_STATE_REGISTRY, Etat.CODEC, Strategie.SECTION_STATES, Blocs.AIR.defaultBlockState())
  return SIEGE_CARTE.codec
}
// « Block{minecraft:stone}[axis=y] » -> « minecraft:stone »
function siegeCarteId(etat) { var t = '' + etat, a = t.indexOf('{'), b = t.indexOf('}'); return a >= 0 && b > a ? t.substring(a + 1, b) : t }
// champ, cle, yHaut : pour une autre soirée que l'attaque de Longoni (la nuit du CHM garde sa propre photo)
function siegeCartePhoto(server, champ, cle, yHaut) {
  try {
    var pd = server.persistentData
    cle = cle || SIEGE_CARTE.cle; yHaut = yHaut || SIEGE_CARTE.yHaut
    if (pd.contains(cle)) { console.info('[Atheria siège] carte : la photo d\'avant est gardée'); return }
    var level = server.overworld(), codec = siegeCarteCodec(), racine = new SIEGE_CARTE.Tag(), n = 0, c = champ || SIEGE.champ
    for (var cx = c[0] >> 4; cx <= c[2] >> 4; cx++) for (var cz = c[1] >> 4; cz <= c[3] >> 4; cz++) {
      var chunk = level.getChunk(cx, cz), t = new SIEGE_CARTE.Tag()
      for (var y = SIEGE_CARTE.yBas; y <= yHaut; y += 16) {
        t.put('' + y, codec.encodeStart(SIEGE_CARTE.ops, chunk.getSection(chunk.getSectionIndex(y)).getStates()).getOrThrow())
        n++
      }
      racine.put(cx + ',' + cz, t)
    }
    pd.put(cle, racine)
    console.info('[Atheria siège] carte : photo du champ de bataille prise (' + n + ' sections, ' + cle + ')')
  } catch (e) { console.error('[Atheria siège] carte, photo : ' + e) }
}
// la porte du district est-elle ouverte ? true, false, ou null si sa bascule n'est pas là (monde sans la porte)
function siegePorteOuverte(level) {
  var b = SIEGE.porteCreate.bascule, bloc = level.getBlock(b[0], b[1], b[2])
  return ('' + bloc.id) == 'create:powered_toggle_latch' ? ('' + bloc.properties.powering) == 'true' : null
}
// au lancement : ouverte, elle se referme toute seule (6 s), par sa bascule comme après un appui sur un bouton
function siegePorteFermer(server) {
  if (!SIEGE.porteCreate.verrou) return
  try {
    var level = server.overworld(), b = SIEGE.porteCreate.bascule
    if (siegePorteOuverte(level) !== true) return
    var pr = level.getBlock(b[0], b[1], b[2]).properties
    server.runCommandSilent('setblock ' + b.join(' ') + ' create:powered_toggle_latch[facing=' + pr.facing + ',powered=' + pr.powered + ',powering=false]')
    console.info('[Atheria siège] porte du district : ouverte au lancement, refermée')
  } catch (e) { console.error('[Atheria siège] porte du district, fermeture : ' + e) }
}
// Ses 2 battants tiennent chacun par une colle Create de 6 x 4 blocs. Banc C du 25/12 : colles d'un seul bloc de haut,
// la porte « fermée » ne bougeait que sa rangée du bas (la pose du jour 1, dans atheria_ouverture.js, ne passe qu'une fois).
// 8 s après le lancement, porte arrêtée et entités chargées : sans 2 colles entières, la fonction de pose du datapack la
// remet (ouverte, puis son mécanisme la ferme en 6 s, pendant le film d'entrée). Banc C : 0 entière, 2 abîmées, reposée,
// fermée en entier 5 s plus tard, intacte après la victoire et la remise de la carte, puis ouverte et refermée au bouton.
function siegePorteColles(server, reste) {
  try {
    if (!SIEGE_VIF.actif || !server.functions.get('atheria_porte:poser').isPresent()) return
    var level = server.overworld(), CP = Java.loadClass('net.minecraft.world.level.ChunkPos')
    var charge = [154, 155, 156].every(cx => level.areEntitiesLoaded(CP.asLong(cx, -186)) && level.areEntitiesLoaded(CP.asLong(cx, -185)))
    var entieres = 0, abimees = 0, bouge = 0
    if (charge) level.getEntitiesWithin(AABB.of(2464, 62, -2962, 2509, 75, -2951)).forEach(e => {
      var t = '' + e.type, b = e.boundingBox
      if (t == 'create:super_glue') { if (b.maxY - b.minY >= 4 && b.maxX - b.minX >= 6) entieres++; else abimees++ }
      else if (t.indexOf('contraption') >= 0) bouge++
    })
    if (!charge || bouge) { if (reste > 1) server.scheduleInTicks(60, () => siegePorteColles(server, reste - 1)); return }
    if (entieres == 2 && !abimees) return
    server.runCommandSilent('function atheria_porte:poser')
    console.warn('[Atheria siège] porte du district : ' + entieres + ' colle(s) entière(s), ' + abimees + ' abîmée(s) : reposée par sa fonction')
  } catch (e) { console.error('[Atheria siège] porte du district, colles : ' + e) }
}
// renvoie le nombre de blocs remis (-1 si la photo n'a pas pu être lue)
function siegeCarteRemettre(server, cle, yHaut) {
  var pd = server.persistentData
  cle = cle || SIEGE_CARTE.cle; yHaut = yHaut || SIEGE_CARTE.yHaut
  if (!pd.contains(cle)) return 0
  var remis = 0, vus = 0, liste = []
  try {
    var level = server.overworld(), codec = siegeCarteCodec(), racine = pd.getCompound(cle)
    var libre = typeof PROTECTION === 'object' ? PROTECTION.poseLibre : /^$/
    var Bloc = Java.loadClass('net.minecraft.world.level.block.Block'), rg = SIEGE.porteCreate.rangee
    var cles = []
    racine.getAllKeys().forEach(k => cles.push('' + k))
    cles.forEach(tr => {
      var a = tr.split(','), cx = Number(a[0]), cz = Number(a[1]), chunk = level.getChunk(cx, cz), t = racine.getCompound(tr)
      for (var y0 = SIEGE_CARTE.yBas; y0 <= yHaut; y0 += 16) {
        if (!t.contains('' + y0)) continue
        var avant = t.get('' + y0), sec = chunk.getSection(chunk.getSectionIndex(y0))
        vus++
        if (codec.encodeStart(SIEGE_CARTE.ops, sec.getStates()).getOrThrow().equals(avant)) continue
        var photo = codec.parse(SIEGE_CARTE.ops, avant).getOrThrow()
        for (var y = 0; y < 16; y++) for (var z = 0; z < 16; z++) for (var x = 0; x < 16; x++) {
          var e0 = photo.get(x, y, z), e1 = sec.getBlockState(x, y, z)
          if (Bloc.getId(e0) == Bloc.getId(e1)) continue
          var id0 = siegeCarteId(e0), id1 = siegeCarteId(e1)
          if (id0 == id1) continue
          if (libre.test(id0) || libre.test(id1) || id0 == 'minecraft:light') continue
          var wx = (cx << 4) + x, wy = y0 + y, wz = (cz << 4) + z
          // la porte du district bouge par son mécanisme : remise d'après la photo dès qu'un bouton avait été pressé pendant
          // l'attaque, elle restait bloquée (tiges et têtes de piston reposées devant des pistons rentrés ; banc du 25/12)
          if (wz == rg[4] && wy >= rg[1] && wy <= rg[3] && wx >= rg[0] && wx <= rg[2]) continue
          if (typeof atheriaProtegeA === 'function' && !atheriaProtegeA(level.dimension, wx, wz)) continue
          level.setBlock(new SIEGE_CARTE.Pos(wx, wy, wz), e0, 18)
          remis++
          if (liste.length < 40) liste.push(wx + ' ' + wy + ' ' + wz + ' ' + id1 + ' -> ' + id0)
        }
      }
    })
    pd.remove(cle)
    console.info('[Atheria siège] carte remise en état : ' + remis + ' bloc(s) sur ' + vus + ' sections' + (liste.length ? ' : ' + liste.join(' ; ') : ''))
    if (remis > 0 && typeof atheriaProtectionJournal === 'function') atheriaProtectionJournal((cle == SIEGE_CARTE.cle ? 'attaque de Longoni' : cle) + ' : ' + remis + ' bloc(s) de la carte remis en place')
    return remis
  } catch (e) { console.error('[Atheria siège] carte, remise en état : ' + e); return -1 }
}

function siegeDebut(ctx) {
  var d = ctx.d, server = ctx.server, level = server.overworld()
  d.phase = 'intro'; d.tPhase = 0; d.v = -1
  d.integrite = SIEGE.integrite
  d.j = {}; d.places = 0; d.bonus = []; d.doubleJusqua = 0; d.mortelJusqua = 0
  // horloge : le crépuscule du jour en cours si on y est encore, sinon celui du lendemain ; jamais de retour d'un jour.
  // Lancée en pleine nuit, l'attaque revient au crépuscule du MÊME jour (le film d'entrée était presque noir, vu au
  // banc le 12/12) : le numéro du jour ne change pas, donc le calendrier de la saison ne bouge pas.
  var t = level.getDayTime(), tod = t % 24000, boucle = typeof cycleBoucle === 'function' && cycleBoucle()
  d.jour = boucle ? 0 : Math.floor(t / 24000) * 24000
  d.heure = tod
  if (tod >= 22500) { d.heure = 0; if (!boucle) d.jour += 24000 }
  else if (tod > SIEGE.heures.intro - 800) d.heure = SIEGE.heures.intro - 800
  d.heureCible = SIEGE.heures.intro
  d.heureDepart = d.heure
  try {
    var GR = Java.loadClass('net.minecraft.world.level.GameRules')
    d.garder = !!server.getGameRules().getBoolean(GR.RULE_KEEPINVENTORY)
  } catch (e) { d.garder = false }
  server.runCommandSilent('gamerule keepInventory true')
  server.runCommandSilent('weather clear 6000')
  var m = siegeMeta(server)
  m.fin = 0; m.joue = Date.now()
  siegeMetaEcrire(server, m)
  siegeForcer(server, true)
  siegePorteFermer(server)
  server.scheduleInTicks(160, () => siegePorteColles(server, 4))
  siegeCartePhoto(server)
  d.gardes = siegeGardes(ctx)
  d.barreVue = null; d.bbPorte = null; d.bbBoss = null
  siegeBarrePoser(ctx)
  // deuxième plan du film d'entrée (le chemin de ronde) : chaque garde a son geste
  server.scheduleInTicks(130, () => siegeGardesGeste(ctx, SIEGE_GESTES.garde, 1, 24))
  // figurants de la première image : la horde au bout de l'avenue
  for (var i = 0; i < 14; i++) {
    var pos = siegeSol(level, 2484 + (i % 5) * 2.5, -2866 - Math.floor(i / 5) * 3, 1)
    if (pos) { var f = siegeCreer(ctx, siegeTirage(SIEGE_VAGUES[0].types), pos, ['siege_figurant', 'siege_c_sud'], true); if (f) server.runCommandSilent('data merge entity ' + f.uuid + ' {Rotation:[180f,0f]}') }
  }
  var amenes = 0, cine = 0
  server.players.forEach(p => {
    if (!siegeParticipe(p)) return
    siegeAmener(ctx, p, 'debut')
    amenes++
  })
  d.introDuree = typeof SIEGE_CINE === 'object' ? SIEGE_CINE.introSec : 0
  // le film part 3 ticks après la téléportation, avec 1,85 s de noir en plus : ses plans commencent 2 s après, comme avant
  var films = {}
  var filmer = (p, avance) => {
    if (!films[p.username] && siegeDansChamp(p.x, p.z) && typeof siegeCineIntro === 'function' && siegeCineIntro(ctx, p, avance)) { films[p.username] = 1; cine++ }
    return films[p.username]
  }
  server.scheduleInTicks(3, () => server.players.forEach(p => { if (siegeParticipe(p)) filmer(p, 1.85) }))
  server.scheduleInTicks(40, () => {
    server.players.forEach(p => {
      if (!siegeParticipe(p)) return
      if (!filmer(p, 0)) server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:event.raid.horn hostile @s ~ ~ ~ 0.8 0.6')   // pas de film : la corne quand même
    })
    console.info('[Atheria siège] ' + amenes + ' joueur(s) amenés à la porte du district, ' + cine + ' cinématique(s) lancée(s), ' + d.gardes + ' gardes')
  })
  // la corne du lancement : le film d'entrée la sonne lui-même à 0,3 s pour ceux qu'il emmène à la porte. Les deux à
  // 2,3 s d'écart se recouvraient 7 à 9 s (une corne dure 9,5 à 11,5 s à cette hauteur) ; ici, seulement pour les autres.
  server.players.forEach(p => { if (!siegeParticipe(p)) server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:event.raid.horn hostile @s ~ ~ ~ 0.8 0.6') })
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:bell', 'L\'attaque de Longoni commence à la porte du district.', 'rouge')
}

function siegeHorloge(ctx) {
  var d = ctx.d, level = ctx.server.overworld()
  if (d.heureCible == null) return
  var pas = d.phase == 'final' ? 260 : d.phase == 'intro' ? Math.max(45, Math.ceil((SIEGE.heures.intro - d.heureDepart) / Math.max(6, d.introDuree - 5))) : 45
  if (d.heure < d.heureCible) d.heure = Math.min(d.heureCible, d.heure + pas)
  var voulu = d.jour + d.heure
  if (level.getDayTime() != voulu) level.setDayTime(voulu)
}

// chaque seconde : où est chaque joueur, ce qu'on lui dit (une seule chose à la fois)
function siegeJoueursTick(ctx) {
  var d = ctx.d, level = ctx.server.overworld(), combat = d.phase == 'vague' || d.phase == 'boss'
  SIEGE_VIF.dedans = {}
  ctx.joueurs().forEach(p => {
    if (atheriaLiveFaux(p) || !siegeParticipe(p)) return
    var f = siegeFiche(d, p.username), nom = '' + p.username   // chaîne JavaScript : la longueur d'une chaîne Java n'est pas un nombre ici
    // il a touché un infecté de l'attaque depuis la dernière seconde : il se bat, il compte pour la taille des vagues
    if (SIEGE_VIF.touche[nom]) { f.va = d.v; delete SIEGE_VIF.touche[nom] }
    // arrivé pendant l'attaque (connexion, sortie du hameau) : amené à la porte après 12 s
    if (!f.kit && !siegeEnCine(p)) {
      // un nouveau qui n'a pas encore lu son carnet reste tranquille au hameau : on ne le jette pas dans la bataille
      if (!(p.tags.contains('carnet_lu') || p.tags.contains('q_ch1_checkpoint') || (typeof atheriaProgAncien === 'function' && atheriaProgAncien(p)))) return
      f.attente = (f.attente || 0) + 1
      if (f.attente == 2) ctx.banniere('danger', 'Longoni est attaquée', 'Porte du district', 'La PAF appelle tous les survivants. Tu y seras amené dans 10 secondes.', [p])
      if (f.attente >= 12) siegeAmener(ctx, p, 'tard')
      return
    }
    if (!combat || siegeEnCine(p)) { f.dedans = 0; f.perche = 0; return }
    var dedans = siegeDansMurs(level, p.x, p.z), dehors = siegeDansChamp(p.x, p.z) && !dedans
    if (dedans) SIEGE_VIF.dedans[nom] = true
    // immobile depuis longtemps : absent (on ne le déplace pas, il ne gagne rien)
    var cle = Math.round(p.x) + ' ' + Math.round(p.z)
    if (f.pos == cle) f.fige = (f.fige || 0) + 1; else { f.fige = 0; f.pos = cle }
    f.oisif++
    // ni un pas ni un infecté abattu depuis une minute et demie : absent (un tireur posté qui abat des infectés n'est pas absent)
    if (f.fige > 90 && f.oisif > 90) return
    if (dedans) {
      f.dedans++
      if (f.dedans == 6) ctx.action(p, 'minecraft:iron_door', 'Longoni se défend dehors : retour devant la porte du district dans 14 secondes.', 'rouge')
      if (f.dedans >= 20) {
        siegeAmener(ctx, p, 'dedans')
        ctx.action(p, 'minecraft:iron_door', 'La PAF te ramène devant la porte : tout le monde défend.', 'ambre')
      }
      return
    }
    f.dedans = 0
    if (!dehors) {
      // parti loin du champ de bataille
      if (f.oisif == 30) ctx.action(p, 'minecraft:compass', 'L\'attaque se joue à la porte du district de Longoni. Reviens.', 'ambre')
      return
    }
    if (p.y > SIEGE.yPerche) {
      f.perche++
      if (f.perche == 6) ctx.action(p, 'minecraft:ladder', 'Perché, tu marques moitié moins. Descends te battre.', 'ambre')
      if (f.perche >= 18 && f.perche % 6 == 0) {
        // les Cracheurs visent ceux qui restent en hauteur
        ctx.server.runCommandSilent('damage ' + nom + ' 3 minecraft:magic')
        ctx.server.runCommandSilent('effect give ' + nom + ' minecraft:slowness 4 1 true')
        ctx.server.runCommandSilent('execute as ' + nom + ' at @s run particle minecraft:sneeze ~ ~1.2 ~ 0.4 0.5 0.4 0.02 30 force')
        ctx.server.runCommandSilent('execute as ' + nom + ' at @s run playsound minecraft:entity.llama.spit hostile @s ~ ~ ~ 1 0.6')
        ctx.action(p, 'minecraft:slime_ball', 'Les Cracheurs t\'ont repéré là-haut. Descends.', 'rouge')
      }
      return
    }
    if (f.perche > 0) f.perche = Math.max(0, f.perche - 3)
    if (f.oisif == 40) ctx.action(p, 'minecraft:iron_sword', 'Les autres ont besoin de toi : abats des infectés ou aide à la mission.', 'ambre')
    // ligne de situation, toutes les 4 secondes, si rien d'autre ne vient d'être dit à ce joueur
    if ((ctx.secondes + nom.length) % 4 == 0 && !(SIEGE_VIF.recent[nom] > Date.now())) siegeStatut(ctx, p)
  })
}

function siegeStatut(ctx, p) {
  var d = ctx.d
  if (d.phase == 'boss') { siegeBossStatut(ctx, p); return }
  if (d.defi) { ctx.action(p, 'minecraft:clock', 'Défi : ' + d.defi.fait + ' sur ' + d.defi.but + ', encore ' + Math.max(0, d.defi.fin - ctx.secondes) + ' s.', 'ambre', d.defi.fait / d.defi.but); return }
  // une fois sur deux la mission, une fois sur deux la vague et la porte
  if (Math.floor(ctx.secondes / 4) % 2 == 0 && siegeMissionStatut(ctx, p)) return
  var fait = Math.max(0, d.totalVague - (d.restants || 0))
  ctx.action(p, 'minecraft:iron_sword', 'Vague ' + (d.v + 1) + ' sur ' + SIEGE_VAGUES.length + ' · encore ' + (d.restants || 0) + ((d.restants || 0) > 1 ? ' infectés' : ' infecté'), '', d.totalVague ? Math.min(1, fait / d.totalVague) : 0)
}

function siegeSeconde(ctx, s) {
  var d = ctx.d
  SIEGE_VIF.actif = true; SIEGE_VIF.marque = ctx.marque; SIEGE_VIF.heure = true; SIEGE_VIF.abords = true; SIEGE_VIF.chemin = true
  SIEGE_VIF.double = d.doubleJusqua > s; SIEGE_VIF.mortel = d.mortelJusqua > s; SIEGE_VIF.phase = d.phase || ''; SIEGE_VIF.bossCoup = d.bossCoup || 1
  siegeSporeMenage(true)
  // répit : pas un infecté sur le champ de bataille (bêta 20/12 : « aucun zombie ne doit être présent durant les 2 minutes »)
  if (d.phase == 'pause' && s % 3 == 0) siegeChampVider(ctx)
  siegeHorloge(ctx)
  siegeJoueursTick(ctx)
  // les gardes du mur ont disparu (redémarrage du serveur, nettoyage d'un autre script) : on les remet à leur poste
  if (s % 15 == 7 && d.phase != 'final') {
    var gardes = siegeEntites(ctx, 'atheria_siege_garde')
    if (gardes.length < (d.gardes || 0)) {
      ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=atheria_siege_garde]')
      d.gardes = siegeGardes(ctx)
      console.info('[Atheria siège] gardes remis à leur poste : ' + d.gardes)
    } else if (gardes.length > (d.gardes || 0)) {
      // après un redémarrage en pleine attaque, les gardes sauvegardés reviennent avec leur morceau de carte, en plus de
      // ceux qu'on vient de remettre (banc 24/12 : 22 gardes pour 11 postes jusqu'à la fin) : un seul par poste
      var postes = {}, enTrop = 0
      gardes.forEach(g => {
        var poste = ''
        g.tags.forEach(t => { if (String(t).indexOf('siege_garde_') == 0) poste = String(t) })
        if (postes[poste]) { g.discard(); enTrop++ } else postes[poste] = true
      })
      console.info('[Atheria siège] gardes en double retirés : ' + enTrop)
    }
  }
  siegeBarreSuivre(ctx)
  if (d.phase == 'intro') {
    // dernier plan du film (la caméra est derrière la horde) : elle se met en marche vers la porte, elle n'attend pas figée
    if (s >= d.introDuree - 6 && s < d.introDuree + 4) {
      if (!d.hordeEnMarche) { d.hordeEnMarche = true; ctx.server.runCommandSilent('execute as @e[tag=' + ctx.marque + ',tag=siege_figurant] run data merge entity @s {NoAI:0b}') }
      else if (s % 2 == 0) siegeEntites(ctx, 'siege_figurant').forEach(m => siegeGuider(m))
    }
    if (s >= d.introDuree + 4) siegeVagueDebut(ctx, 0)
    return
  }
  if (d.phase == 'presentation') {
    if (s >= d.finPresentation) siegeVagueDebut(ctx, d.v)
    return
  }
  if (d.phase == 'vague' || d.phase == 'boss') { siegeVagueTick(ctx); return }
  if (d.phase == 'pause') { siegePauseTick(ctx); return }
  if (d.phase == 'final') { if (s >= d.finFilm) ctx.terminer() }
}

// victoire ou défaite : film de fin, puis les récompenses
function siegeFinDebut(ctx, victoire) {
  var d = ctx.d
  if (d.phase == 'final') return
  d.victoire = victoire; d.phase = 'final'; d.tPhase = ctx.secondes; d.recompenser = true
  siegeMissionFin(ctx)
  siegeEntites(ctx, 'atheria_siege_mob').forEach(m => m.discard())
  siegeRetirerBombes(ctx)
  siegeRelever(ctx)
  ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=atheria_siege_bonus]')
  d.bonus = []
  if (victoire) { d.heureCible = SIEGE.heures.aube; ctx.server.runCommandSilent('weather clear 6000') }
  var duree = 6, lance = 0
  if (typeof siegeCineFin === 'function') siegeJoueurs(ctx).forEach(p => { var k = siegeCineFin(ctx, p, victoire); if (k) { lance++; duree = k } })
  if (!lance) ctx.banniere(victoire ? 'fin' : 'danger', 'L\'attaque de Longoni', victoire ? 'Le district a tenu' : 'La porte a cédé',
    victoire ? 'L\'Obusier est tombé. La porte du district tient à ' + d.integrite + ' %.' : 'La PAF se replie derrière le second mur. Longoni compte ses blessés.', siegeJoueurs(ctx))
  d.finFilm = ctx.secondes + duree + 2
  if (typeof atheriaLiveMusique === 'function') atheriaLiveMusique(ctx.server, ctx.etat, victoire ? 'siege_victoire' : 'siege_defaite')
  // tout le monde joue la fin : les gardes sur le mur, les habitants dans Longoni, les joueurs devant la porte au moment du podium
  siegeBarresRetirer(ctx.server); d.bbPorte = null; d.bbBoss = null
  var server = ctx.server, gestes = victoire ? SIEGE_GESTES.victoire : SIEGE_GESTES.defaite
  for (var k = 0; k * 6 < duree + 2; k++) server.scheduleInTicks(4 + k * 125, () => siegeGardesGeste(ctx, gestes, 1, 20))
  if (victoire) {
    siegeHabitantsFete(ctx)
    server.scheduleInTicks(150, () => siegeHabitantsFete(ctx))
    // 25/12 (Mika : une mise en scène par place, plus la même pour les 3) : chacun son geste et sa gerbe, du bronze à l'or
    var podium = siegeClassement(ctx).slice(0, 3).map(x => x[0])
    server.scheduleInTicks(125, () => siegeJoueurs(ctx).forEach(p => {
      var rang = podium.indexOf('' + p.username)
      siegeGeste(p, rang < 0 ? 'sp_applaudir' : SIEGE_PODIUM[rang].geste, 110, rang < 0 ? Math.floor(Math.random() * 10) : 0)
      if (rang >= 0) server.scheduleInTicks(10 + (2 - rang) * 20, () => siegePodiumGerbe(p, rang))
    }))
  }
  if (typeof atheriaDiscord === 'function') {
    var top = siegeClassement(ctx).slice(0, 3).map((x, i) => (i + 1) + '. ' + x[0] + ' (' + x[1] + ' points)').join(', ')
    atheriaDiscord(D => D.majeur(victoire ? 'evenement' : 'danger', victoire ? 'Longoni a tenu' : 'La porte du district a cédé',
      (victoire ? 'L\'Obusier est tombé. La porte du district tient à ' + d.integrite + ' %.' : 'La PAF s\'est repliée derrière le second mur.') + (top ? ' Podium : ' + top + '.' : '')))
  }
  console.info('[Atheria siège] fin : ' + (victoire ? 'victoire' : 'défaite') + ', porte ' + d.integrite + ' %')
}

// récompenses en plus de celles du cadre (présence, insigne, points d'honneur des trois premiers)
function siegeRecompenses(ctx) {
  var d = ctx.d, server = ctx.server, e = ctx.etat
  if (SIEGE.classement == 'tues') Object.keys(d.j).forEach(k => { if (e.scores[k] > 0 || d.j[k].k > 0) e.scores[k] = d.j[k].k })
  var cl = siegeClassement(ctx), m = atheriaLiveMemoire(server)
  // médailles de fin
  var meilleur = (champ) => { var b = null; Object.keys(d.j).forEach(k => { if (d.j[k][champ] > 0 && (!b || d.j[k][champ] > d.j[b][champ])) b = k }); return b }
  var fin = [['sauves', 'sauveteur'], ['proj', 'eclaireur'], ['caisses', 'porteur'], ['nids', 'briseur'], ['gros', 'chasseur']]
  fin.forEach(x => { var b = meilleur(x[0]); if (b && d.j[b].med.indexOf(x[1]) < 0) d.j[b].med.push(x[1]) })
  cl.forEach((x, i) => {
    var nom = x[0], f = siegeFiche(d, nom), bons = 0
    if (i < 3) bons += SIEGE.recompenses.podium[i]
    if (d.victoire) bons += SIEGE.recompenses.victoire
    bons += f.med.length * SIEGE.recompenses.medaille
    var objets = i == 0 ? [['atheria:trousse_soins', 3], ['tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]', 60]] : i < 3 ? [['atheria:trousse_soins', 1], ['tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]', 30]] : []
    if (bons > 0 || objets.length) atheriaLiveDonner(server, m, nom, bons, objets, d.victoire ? ['siege_longoni_tenu'] : [], null)
  })
  atheriaLiveMemoireEcrire(server, m)
  // fiche de fin de chacun, une fois la bannière de récompense passée
  server.scheduleInTicks(260, () => server.players.forEach(p => {
    var f = d.j[p.username], rang = -1
    cl.forEach((x, i) => { if (x[0] == p.username) rang = i })
    if (!f || rang < 0) return
    atheriaHudNote(p, 'L\'attaque de Longoni', 'Tu finis ' + (rang + 1) + (rang ? 'e' : 'er') + ' sur ' + cl.length + ' : ' + cl[rang][1] + ' points, ' + f.k + ' infectés abattus' +
      (f.med.length ? ', ' + f.med.length + ' médaille' + (f.med.length > 1 ? 's' : '') : '') + '.', (rang + 1) + '/' + cl.length)
  }))
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:shield', d.victoire ? 'Le district de Longoni a tenu : l\'Obusier est tombé devant sa porte.' : 'La porte du district a cédé. La PAF s\'est repliée derrière le second mur.', d.victoire ? 'or' : 'rouge')
}

// Bombes de l'Obusier encore en l'air, et leur nuage : sans leur tireur, plus rien ne les empêchait de creuser le sol à
// l'impact (cratère de 11 blocs devant la porte à la fin d'un essai, 13/12). On les retire dès que l'attaque s'arrête ou que
// le boss tombe. atheria_protection.js arrête de son côté celles qui tomberaient quand même dans une zone protégée.
var SIEGE_BOMBES = { 'spore:flesh_bomb': 1, 'spore:drowned_flesh_bomb': 1, 'spore:nuke': 1 }
function siegeRetirerBombes(ctx) {
  var n = 0
  try {
    ctx.server.overworld().getEntities().forEach(m => {
      try { if (SIEGE_BOMBES['' + m.type] && siegeDansChamp(m.x, m.z)) { m.discard(); n++ } } catch (e) { }
    })
  } catch (e) { console.error('[Atheria siège] bombes : ' + e) }
  if (n) console.info('[Atheria siège] ' + n + ' bombe(s) en vol retirée(s)')
  return n
}

// Les points d'apparition sont à 80-120 blocs de la porte : au-delà de la distance de simulation (6 tronçons sur le
// serveur), un infecté y restait figé ou n'apparaissait pas, et la vague ne finissait qu'au garde-fou (bêta 20/12).
// Les tronçons des couloirs (points d'apparition + route) restent chargés pendant l'attaque : une vingtaine en tout.
function siegeCouloirsCharges(ctx, op) {
  var vus = {}
  Object.keys(SIEGE.couloirs).forEach(k => SIEGE.couloirs[k].pts.concat(SIEGE.couloirs[k].route).forEach(p => {
    var cle = (p[0] >> 4) + ',' + (p[1] >> 4)
    if (vus[cle]) return
    vus[cle] = 1
    ctx.server.runCommandSilent('execute in minecraft:overworld run forceload ' + op + ' ' + p[0] + ' ' + p[1])
  }))
}

// gagnée, perdue ou arrêtée : un joueur à terre à la fin mourait seul une fois la bataille finie, et perdait tout (keepInventory
// est rendu) ; film du PC du 25/12, « Mort dans 128 s » par-dessus les récompenses
function siegeRelever(ctx) {
  if (typeof atheriaRelever !== 'function') return
  siegeJoueurs(ctx).forEach(p => { if (atheriaRelever(p)) console.info('[Atheria siège] ' + p.username + ' relevé à la fin de l\'attaque') })
}

function siegeNettoyer(ctx) {
  siegeCouloirsCharges(ctx, 'remove')
  siegeRelever(ctx)
  var d = ctx.d, server = ctx.server
  server.getAllLevels().forEach(level => level.getEntities().forEach(m => {
    try {
      if (m.tags.contains('atheria_live')) { m.discard(); return }
      // restes des infectés du mod Spore sur le champ de bataille : morceaux de corps, odeurs, butin au sol
      var id = '' + m.type
      // un bloc lancé par un Koro peut finir figé en l'air loin du champ de bataille (zone qui ne tourne plus) : on l'enlève partout
      if (id == 'spore:thrown_block') { m.discard(); return }
      if (!siegeDansChamp(m.x, m.z)) return
      if (SIEGE_BOMBES[id]) { m.discard(); return }
      if (id == 'spore:corpse_piece' || id == 'spore:scent') m.discard()
      else if (id == 'minecraft:item' && ('' + m.item.id).indexOf('spore:') == 0) m.discard()
    } catch (e) { }
  }))
  server.runCommandSilent('gamerule keepInventory ' + (d.garder ? 'true' : 'false'))
  server.runCommandSilent('weather clear 6000')
  server.runCommandSilent('effect clear @a minecraft:glowing')
  server.players.forEach(p => { p.removeTag('atheria_siege_porteur') })
  siegeReprendrePrets(server)
  siegeBarresRetirer(server)
  siegeFuseesEteindre(server, d)
  siegeCarteRemettre(server)
  siegeForcer(server, false)
  var mt = siegeMeta(server)
  mt.finie = Date.now(); mt.fin = 0
  siegeMetaEcrire(server, mt)
  // ceux qui étaient loin de Longoni au lancement peuvent y retourner
  server.scheduleInTicks(420, () => server.players.forEach(p => {
    if (String(p.persistentData.getString('atheria_siege_retour') || '')) atheriaHudAction(p, 'minecraft:compass', 'Tu étais loin avant l\'attaque : la commande /siege_retour te ramène où tu étais (15 minutes).', 'ambre')
  }))
  SIEGE_VIF.fini = Date.now()   // les PNJ de la porte laissent lire récompenses et fiche de fin (atheria_pnj_vie.js)
  SIEGE_VIF.actif = false; SIEGE_VIF.heure = false; SIEGE_VIF.chemin = false; SIEGE_VIF.abords = false; SIEGE_VIF.double = false; SIEGE_VIF.mortel = false; SIEGE_VIF.bossCoup = 1; SIEGE_VIF.dedans = {}
}

atheriaLiveDeclarer('siege', {
  titre: 'L\'attaque de Longoni',
  surtitre: 'Ouverture',
  radio: 'paf',
  annonce: 'PAF, haut-parleur : une horde marche sur le district de Longoni. Tous les survivants à la porte du district.',
  consigne: 'Une horde attaque le district de Longoni par la RN1. Tiens la porte du district avec la PAF.',
  dureeMin: 90,
  sansConsolation: true,
  sansRadioFin: true,
  objets: [['atheria:ration', 3], ['atheria:trousse_soins', 1]],
  titreGagnant: ['defenseur_longoni', 'Défenseur de Longoni'],
  // présent = a vraiment joué dans la dernière minute (ni perché à ne rien faire, ni à l'abri, ni immobile)
  surPlace: (ctx, p) => { var f = ctx.d.j ? ctx.d.j[p.username] : null; return !!f && ctx.secondes - f.vu < 60 },
  debut: ctx => siegeDebut(ctx),
  seconde: (ctx, s) => siegeSeconde(ctx, s),
  fin: ctx => {
    try { if (ctx.d.recompenser) siegeRecompenses(ctx) } catch (e) { console.error('[Atheria siège] récompenses : ' + e) }
    siegeNettoyer(ctx)
  }
})

// lancement par Mika : pas d'annonce du cadre (la cinématique d'entrée la remplace), tout part à la seconde suivante
function atheriaSiegeLancer(server) {
  if (atheriaLiveEtat(server)) return 'Une soirée est déjà en cours (/live etat, /live stop).'
  var e = { nom: 'siege', id: Date.now(), phase: 'encours', t0: Date.now(), scores: {}, presence: {}, inscrits: [], data: {}, dits: {} }
  atheriaLiveEcrire(server, e)
  var ctx = atheriaLiveCtx(server, e)
  SIEGE_VIF.actif = true; SIEGE_VIF.marque = ctx.marque; SIEGE_VIF.heure = true; SIEGE_VIF.abords = true; SIEGE_VIF.chemin = true
  try { siegeDebut(ctx) } catch (x) { console.error('[Atheria siège] début : ' + x); atheriaLiveEcrire(server, null); siegeNettoyer(ctx); return 'Le lancement a échoué : ' + x }
  atheriaLiveEcrire(server, e)
  atheriaLiveMusique(server, e, 'siege_debut')
  atheriaLiveEcrire(server, e)
  // lancée sans passer par l'annonce du moteur des soirées, donc sans sa sauvegarde de début : un serveur coupé net dans
  // les 5 minutes redémarrait sans l'attaque ni la photo du champ de bataille (banc, 24/12 : « Rien en cours. »).
  // Un tick plus tard, pas ici : les commandes lancées depuis « /siege lancer » (téléportation à la porte, matériel,
  // règle keepInventory) ne s'exécutent qu'après son retour, et la sauvegarde partait sans elles (banc, 24/12 : au
  // redémarrage l'attaque reprenait avec keepInventory false).
  server.scheduleInTicks(1, () => atheriaLiveSurDisque(server))
  return 'L\'attaque de Longoni est lancée : tout le monde est amené à la porte du district.'
}

// ---------- chaque seconde et quatre fois par seconde ----------
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 == 11) {
    var e = atheriaLiveEtat(server)
    if (!e || e.nom != 'siege') {
      if (SIEGE_VIF.actif) { SIEGE_VIF.actif = false; SIEGE_VIF.heure = false; SIEGE_VIF.chemin = false; SIEGE_VIF.double = false; SIEGE_VIF.mortel = false }
      siegeSporeMenage(false)
      siegeCompteTick(server)
      // hors attaque, une arme prêtée par la PAF n'existe pas
      if (server.tickCount % 200 == 11) siegeReprendrePrets(server)
    }
  }
  // la corne du répit, au tick près : 6 s avant la vague, à l'instant où tombe la chute du morceau chez les joueurs
  if (SIEGE_VIF.corne && SIEGE_VIF.actif && SIEGE_VIF.phase == 'pause' && Date.now() >= SIEGE_VIF.corne) {
    SIEGE_VIF.corne = 0
    siegeSon({ server: server }, 'minecraft:event.raid.horn', 0.8, 0.7)
  }
  if (!SIEGE_VIF.actif || server.tickCount % 5 != 3) return
  // bonus au sol : ramassés en passant dessus
  var et = atheriaLiveEtat(server)
  if (!et || et.nom != 'siege' || !et.data.bonus || !et.data.bonus.length) return
  var ctx = atheriaLiveCtx(server, et), d = ctx.d, change = false, joueurs = siegeJoueurs(ctx)
  d.bonus = d.bonus.filter(b => {
    if (ctx.secondes >= b.fin) { siegeBonusRetirer(ctx, b); change = true; return false }
    for (var i = 0; i < joueurs.length; i++) {
      var p = joueurs[i], dx = p.x - b.x, dz = p.z - b.z, dy = p.y - b.y
      if (dx * dx + dz * dz < 2.9 && dy > -2.5 && dy < 2.5 && !siegeEnCine(p)) { siegeBonusRetirer(ctx, b); siegeBonusPrendre(ctx, b, p); change = true; return false }
    }
    if (server.tickCount % 20 == 3) server.runCommandSilent('execute in minecraft:overworld positioned ' + b.x + ' ' + (b.y + 1) + ' ' + b.z + ' run particle minecraft:end_rod ~ ~ ~ 0.25 0.4 0.25 0.01 4 force')
    return true
  })
  if (change) atheriaLiveEcrire(server, et)
})

// ---------- infecté abattu ----------
// un réfugié escorté est tombé : son escorte l'apprend tout de suite
function siegeRefugieMort(m) {
  try {
    var server = m.server, e = atheriaLiveEtat(server)
    if (!e || e.nom != 'siege' || !e.data.mission || e.data.mission.cle != 'refugies') return
    var ms = e.data.mission, ctx = atheriaLiveCtx(server, e)
    ms.perdus = (ms.perdus || 0) + 1
    for (var g = 0; g < ms.pts.length; g++) {
      if (!m.tags.contains('atheria_refugie_' + g) || !ms.suit[g]) continue
      var chef = ctx.trouver(ms.suit[g])
      if (chef) { ctx.action(chef, 'minecraft:lead', 'Un réfugié est tombé. Reste près de ceux qui te suivent.', 'rouge'); SIEGE_VIF.recent['' + chef.username] = Date.now() + 4000 }
    }
    atheriaLiveEcrire(server, e)
  } catch (err) { }
}

// Pendant l'attaque, la porte du district peut se fermer mais plus s'ouvrir : un appui sur un de ses 4 boutons l'ouvrait
// aux infectés pendant que tout le monde la défend, et chaque appui suivant la faisait battre. Un admin en créatif passe.
BlockEvents.rightClicked(event => {
  if (!SIEGE_VIF.actif || !SIEGE.porteCreate.verrou) return
  var b = event.block, g = SIEGE.porteCreate, p = event.player
  if (b.y != g.yBouton || !g.boutons.some(k => k[0] == b.x && k[1] == b.z)) return
  if (!p || p.isCreative() || siegePorteOuverte(event.level) !== false) return
  if (('' + event.hand) == 'MAIN_HAND') {
    atheriaHudAction(p, 'minecraft:iron_door', 'La porte du district reste fermée jusqu\'à la fin de l\'attaque.', 'rouge')
    SIEGE_VIF.recent['' + p.username] = Date.now() + 4000   // la ligne de situation attend, sinon elle l'efface dans la seconde
  }
  event.cancel()
})

EntityEvents.death(event => {
  var m = event.entity
  if (SIEGE_VIF.actif && m.tags.contains('atheria_refugie')) { siegeRefugieMort(m); return }
  if (!SIEGE_VIF.actif || !m.tags.contains('atheria_siege_mob')) return
  var server = m.server, e = atheriaLiveEtat(server)
  if (!e || e.nom != 'siege' || e.phase != 'encours' || !m.tags.contains('atheria_live_' + e.id)) return
  var ctx = atheriaLiveCtx(server, e), d = ctx.d
  var src = event.source, p = src ? src.actual : null
  // achevé par un garde ou une explosion : le point va au dernier joueur qui l'a touché dans les 6 secondes
  if (!p || !p.isPlayer()) {
    var dn = String(m.persistentData.getString('atheria_siege_par') || ''), quand = m.persistentData.getLong('atheria_siege_quand')
    p = dn && Date.now() - quand < 6000 ? ctx.trouver(dn) : null
  }
  d.tuesVague = (d.tuesVague || 0) + 1
  if (d.defi) d.defi.fait++
  var id = '' + m.type, classe = m.tags.contains('siege_boss') ? 'boss' : m.tags.contains('siege_nid') ? 'nid' : siegeClasse(id)
  if (classe == 'boss') siegeBossMort(ctx, p)
  if (classe == 'nid') siegeNidMort(ctx, m, p)
  if (p && p.isPlayer() && !atheriaLiveFaux(p)) {
    var f = siegeActif(ctx, p), perche = p.y > SIEGE.yPerche && classe != 'boss'
    f.k++; f.serie++; f.serieMax = Math.max(f.serieMax, f.serie)
    if (classe == 'hyper' || classe == 'boss') f.gros++
    var pts = siegePoints(ctx, p, SIEGE.points[classe], perche)
    if (!d.premierSang) { d.premierSang = p.username; pts += siegePoints(ctx, p, 50); siegeMedaille(ctx, p, 'premier_sang', 'Médaille « Premier sang » : le premier infecté de la soirée, 50 points.') }
    else if (f.serie == 10) { siegePoints(ctx, p, 50); siegeMedaille(ctx, p, 'serie10', 'Médaille « Série de 10 » : 10 infectés sans tomber, 50 points.') }
    else if (f.serie == 25) { siegePoints(ctx, p, 120); siegeMedaille(ctx, p, 'serie25', 'Médaille « Série de 25 » : 25 infectés sans tomber, 120 points.') }
    else if (classe == 'hyper') siegeMedaille(ctx, p, 'geant', 'Médaille « Tueur de géants » : un Koro géant abattu.')
    else {
      var dxp = m.x - SIEGE.porte[0], dzp = m.z - SIEGE.porte[2]
      if (dxp * dxp + dzp * dzp < 196) { f.porte++; if (f.porte == 10) siegeMedaille(ctx, p, 'rempart', 'Médaille « Dernier rempart » : 10 infectés abattus au pied de la porte.') }
      if (!(SIEGE_VIF.recent['m' + p.username] > Date.now())) ctx.action(p, 'minecraft:iron_sword', '+' + pts + (SIEGE_NOMS[id] ? ' ' + SIEGE_NOMS[id] : '') + ' · ' + f.k + ' abattus', perche ? 'ambre' : 'vert')
    }
    SIEGE_VIF.recent[p.username] = Date.now() + 3500
  }
  if (classe != 'boss') siegeBonusLacher(ctx, m.x, m.y, m.z, false)
  atheriaLiveEcrire(server, e)
})

// dégâts : qui a touché quoi ; rien ne se tire depuis l'intérieur des murs ; bouclier du boss ; tir mortel
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  if (!SIEGE_VIF.actif) return
  var v = event.getEntity()
  if (v.level.isClientSide() || v.isPlayer() || !v.tags.contains('atheria_siege_mob')) return
  var a = event.getSource().actual
  if (a == null || !a.isPlayer()) return
  var nom = '' + a.username
  if (SIEGE_VIF.dedans[nom]) { event.setCanceled(true); return }
  SIEGE_VIF.touche[nom] = true
  if (v.tags.contains('siege_bouclier')) {
    event.setCanceled(true)
    if (!(SIEGE_VIF.recent['b' + nom] > Date.now())) {
      SIEGE_VIF.recent['b' + nom] = Date.now() + 4000; SIEGE_VIF.recent[nom] = Date.now() + 3500
      atheriaHudAction(a, 'minecraft:shield', 'Rien ne l\'entame tant que son escorte vit. Élimine l\'escorte.', 'rouge')
      v.server.runCommandSilent('execute as ' + nom + ' at @s run playsound minecraft:item.shield.block hostile @s ~ ~ ~ 1 0.6')
    }
    return
  }
  v.persistentData.putString('atheria_siege_par', nom)
  v.persistentData.putLong('atheria_siege_quand', Date.now())
  if (SIEGE_VIF.bossCoup < 1 && v.tags.contains('siege_boss')) event.setAmount(event.getAmount() * SIEGE_VIF.bossCoup)
  if (SIEGE_VIF.mortel && !v.tags.contains('siege_boss') && !v.tags.contains('siege_nid')) event.setAmount(event.getAmount() * 8)
})

// créatures apparues toutes seules sur le champ de bataille pendant l'attaque (appelées par une Sirène, lâchées par
// l'Obusier, sorties de la nuit) : elles font partie de l'attaque, comptent et partent avec elle
// Les infectés de l'attaque n'en veulent qu'aux joueurs et à la porte : ils laissent les habitants et les gardes de Longoni
// (sinon ils s'acharnent sur un garde du mur, le tuent, et la vague n'avance plus). Les réfugiés non plus : ils ne peuvent
// pas mourir, et des infectés qui s'acharnaient sur eux y restaient collés jusqu'à la limite de la vague (essai PC du 13/12).
// Le danger de l'escorte reste entier : un infecté à quatre blocs fige les réfugiés, il faut leur ouvrir la route.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent', event => {
  if (!SIEGE_VIF.actif) return
  try {
    var m = event.getEntity(), t = event.getNewAboutToBeSetTarget()
    if (!t || !m.tags.contains('atheria_siege_mob')) return
    // ... et un joueur seulement de près (SIEGE.rayonCible) : les infectés se passent leur cible de proche en proche, toute
    // la vague visait un défenseur à 100 blocs et quittait sa route. Le boss garde sa portée.
    if (!t.isPlayer() || (!m.tags.contains('siege_boss') && m.distanceToSqr(t) > SIEGE.rayonCible * SIEGE.rayonCible)) event.setCanceled(true)
    // il vient de lâcher un joueur hors d'atteinte (siegeGuider) : jusqu'à la fin du délai il ne reprend personne en
    // hauteur (deux joueurs sur le même toit se le renvoyaient), mais un joueur à sa portée, au sol, oui
    else if (t.y - m.y >= SIEGE.sousJoueur.haut && m.persistentData.getLong('siege_lache') > m.level.getTime()) event.setCanceled(true)
  } catch (err) { }
})
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  if (!SIEGE_VIF.actif) return
  try {
    var v = event.getEntity()
    if (v.level.isClientSide() || v.isPlayer() || !v.tags.contains('ahab')) return
    var a = event.getSource().actual
    if (a != null && a.tags.contains('atheria_siege_mob')) event.setCanceled(true)
  } catch (err) { }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  if (!SIEGE_VIF.actif) return
  var level = event.getLevel()
  if (level.isClientSide()) return
  var e = event.getEntity()
  try {
    if (e.isPlayer() || !e.isLiving() || e.tags.contains('atheria_live') || !siegeDansChamp(e.x, e.z)) return
    if (typeof atheriaEstMonstre === 'function' && !atheriaEstMonstre(e)) return
    // Bêta 20/12 : tout monstre apparu sur le champ était adopté par la vague (apparitions naturelles, hordes, monstres
    // rechargés avec leur tronçon) : le compteur ne faisait que monter, le garde-fou finissait chaque vague et des
    // infectés arrivaient pendant le répit. Seuls comptent maintenant ceux qui naissent d'un infecté de la vague (Sirène,
    // Obusier, nids), pendant la vague, à moins de 10 blocs de lui, et pas plus de invitesMax par vague. Le reste n'apparaît pas.
    var enVague = SIEGE_VIF.phase == 'vague' || SIEGE_VIF.phase == 'boss'
    if (enVague && SIEGE_VIF.invites < SIEGE.invitesMax && siegeNeDUnInfecte(level, e)) {
      SIEGE_VIF.invites++
      e.addTag('atheria_live'); e.addTag(SIEGE_VIF.marque); e.addTag('atheria_siege_mob'); e.addTag('siege_' + siegeClasse('' + e.type)); e.addTag('siege_invite')
      return
    }
    event.setCanceled(true)
  } catch (err) { }
})

function siegeNeDUnInfecte(level, e) {
  var l = level.getEntities(null, new SiegeAABB(e.x - 10, e.y - 6, e.z - 10, e.x + 10, e.y + 6, e.z + 10))
  for (var i = 0; i < l.size(); i++) if (l.get(i).tags.contains('atheria_siege_mob')) return true
  return false
}

// répit : retire tout monstre resté sur le champ de bataille (traînard, nid exclu, monstre d'avant l'attaque)
function siegeChampVider(ctx) {
  var c = SIEGE.champ, level = ctx.server.overworld()
  try {
    level.getEntities(null, new SiegeAABB(c[0], level.getMinBuildHeight(), c[1], c[2] + 1, level.getMaxBuildHeight(), c[3] + 1)).forEach(m => {
      if (m.isPlayer() || !m.isAlive() || m.tags.contains('siege_nid') || m.tags.contains('atheria_siege_garde') || m.tags.contains('atheria_refugie')) return
      if (m.tags.contains('atheria_siege_mob') || (typeof atheriaEstMonstre === 'function' && atheriaEstMonstre(m) && !m.tags.contains('atheria_live'))) m.discard()
    })
  } catch (e) { console.error('[Atheria siège] vider : ' + e) }
}

// mort d'un joueur pendant l'attaque : il repart de la porte, rien n'est perdu
PlayerEvents.respawned(event => {
  if (!SIEGE_VIF.actif) return
  var p = event.player, server = p.server
  server.scheduleInTicks(2, () => {
    var e = atheriaLiveEtat(server)
    if (!e || e.nom != 'siege' || !e.data.j || !e.data.j[p.username]) return
    var ctx = atheriaLiveCtx(server, e), f = siegeFiche(ctx.d, p.username)
    f.m++; f.serie = 0
    p.removeTag('atheria_siege_porteur')
    siegeAmener(ctx, p, 'mort')
    ctx.action(p, 'minecraft:totem_of_undying', 'Tu repars de la porte. Tu n\'as rien perdu.', 'ambre')
    SIEGE_VIF.recent[p.username] = Date.now() + 4000
    atheriaLiveEcrire(server, e)
  })
})

PlayerEvents.loggedIn(event => {
  var p = event.player, server = p.server
  var m = siegeMeta(server)
  if (!m.fin || atheriaLiveEtat(server)) return
  var reste = Math.ceil((m.fin - Date.now()) / 60000)
  // le compte à rebours tourne : on le dit à celui qui arrive, une fois son écran chargé
  server.scheduleInTicks(500, () => {
    if (!siegeParticipe(p)) return
    atheriaHudBanniere(p, 'danger', 'Longoni', 'Une horde approche', reste > 0 ? 'Elle sera à la porte du district dans ' + siegeDuree(reste) + '. Prépare une arme, des soins, des munitions.' : 'L\'appel à la porte du district peut tomber d\'une seconde à l\'autre.')
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  var enCours = ctx => { var e = atheriaLiveEtat(ctx.source.server); return e && e.nom == 'siege' && e.phase == 'encours' ? e : null }
  event.register(Commands.literal('siege').requires(src => src.hasPermission(2))
    .then(Commands.literal('compte')
      .executes(ctx => dire(ctx, atheriaSiegeCompte(ctx.source.server, null)))
      .then(Commands.literal('stop').executes(ctx => {
        var s = ctx.source.server, m = siegeMeta(s)
        m.fin = 0; m.arrete = true; siegeMetaEcrire(s, m); SIEGE_VIF.abords = false
        return dire(ctx, 'Compte à rebours arrêté. Les abords de Longoni redeviennent sûrs.')
      }))
      .then(Commands.argument('minutes', Arg.INTEGER.create(event)).executes(ctx => dire(ctx, atheriaSiegeCompte(ctx.source.server, Arg.INTEGER.getResult(ctx, 'minutes'))))))
    .then(Commands.literal('lancer').executes(ctx => dire(ctx, atheriaSiegeLancer(ctx.source.server))))
    .then(Commands.literal('etat').executes(ctx => {
      var s = ctx.source.server, e = enCours(ctx), m = siegeMeta(s)
      if (!e) return dire(ctx, m.fin ? (m.fin > Date.now() ? 'Compte à rebours : encore ' + siegeDuree(Math.ceil((m.fin - Date.now()) / 60000)) + '.' : 'Compte à rebours terminé : /siege lancer.') : 'Rien en cours.' + (m.joue ? ' L\'attaque a déjà été jouée.' : '') + ' /siege compte [minutes], /siege lancer.')
      var d = e.data
      return dire(ctx, 'Attaque de Longoni : ' + d.phase + ', vague ' + (d.v + 1) + ' sur ' + SIEGE_VAGUES.length + ', encore ' + (d.restants || 0) + ' infectés, porte ' + d.integrite + ' %, ' + Object.keys(d.j).length + ' joueurs. Scores : ' + (Object.keys(e.scores).map(k => k + ' ' + e.scores[k]).join(', ') || 'aucun') + '.')
    }))
    .then(Commands.literal('vague').then(Commands.argument('n', Arg.INTEGER.create(event)).executes(ctx => {
      var s = ctx.source.server, e = enCours(ctx)
      if (!e) return dire(ctx, 'L\'attaque n\'est pas en cours.')
      var n = Math.max(1, Math.min(SIEGE_VAGUES.length, Arg.INTEGER.getResult(ctx, 'n')))
      var c = atheriaLiveCtx(s, e)
      siegeMissionFin(c)
      siegeEntites(c, 'atheria_siege_mob').forEach(m => m.discard())
      // saut de vague : tous ceux qui ont été amenés à la porte comptent pour la taille de cette vague
      Object.keys(c.d.j).forEach(k => { if (c.d.j[k].kit) c.d.j[k].va = n - 2 })
      siegePresentation(c, n - 1)
      atheriaLiveEcrire(s, e)
      return dire(ctx, 'Vague ' + n + ' : présentation lancée.')
    })))
    .then(Commands.literal('porte').then(Commands.argument('n', Arg.INTEGER.create(event)).executes(ctx => {
      var s = ctx.source.server, e = enCours(ctx)
      if (!e) return dire(ctx, 'L\'attaque n\'est pas en cours.')
      e.data.integrite = Math.max(1, Math.min(100, Arg.INTEGER.getResult(ctx, 'n')))
      atheriaLiveEcrire(s, e)
      return dire(ctx, 'Porte à ' + e.data.integrite + ' %.')
    })))
    .then(Commands.literal('fin').executes(ctx => {
      var s = ctx.source.server, e = enCours(ctx)
      if (!e) return dire(ctx, 'L\'attaque n\'est pas en cours.')
      siegeFinDebut(atheriaLiveCtx(s, e), true)
      atheriaLiveEcrire(s, e)
      return dire(ctx, 'Victoire déclarée : film de fin, puis récompenses.')
    })))
  // retour de ceux qui étaient loin de Longoni au lancement (15 minutes après la fin)
  event.register(Commands.literal('siege_retour').executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    var brut = String(p.persistentData.getString('atheria_siege_retour') || '').split(' ')
    if (brut.length < 4) { atheriaHudActionDemandee(p, 'minecraft:compass', 'Tu n\'as pas de retour en attente.', 'ambre'); return 1 }
    if (SIEGE_VIF.actif) { atheriaHudActionDemandee(p, 'minecraft:compass', 'Pas pendant l\'attaque.', 'rouge'); return 1 }
    var m = siegeMeta(p.server)
    if (Date.now() - (m.finie || 0) > 15 * 60000) { p.persistentData.remove('atheria_siege_retour'); atheriaHudActionDemandee(p, 'minecraft:compass', 'Trop tard : le retour n\'était proposé que 15 minutes.', 'ambre'); return 1 }
    if (typeof atheriaEnCombat === 'function' && atheriaEnCombat(p, 30)) { atheriaHudActionDemandee(p, 'minecraft:barrier', 'Pas en plein combat. Réessaie dans 30 s sans être touché.', 'rouge'); return 1 }
    p.persistentData.remove('atheria_siege_retour')
    if (p.isPassenger() && typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p)   // descente propre d'un véhicule (atheria_rallye_mts.js)
    p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + brut[0] + ' ' + brut[1] + ' ' + brut[2])
    if (typeof atheriaCineProteger === 'function') atheriaCineProteger(p, 4)
    return 1
  }))
})

// ---------- missions : une par vague, jamais la même ----------
var SIEGE_MISSIONS = {
  refugies: { pts: [[2572, -2872], [2472, -2834]], n: 3 },
  projecteurs: { pts: [[2462, -2897], [2520, -2884], [2489, -2850]], sec: 12 },
  caisses: { pts: [[2540, -2872], [2448, -2898], [2488, -2852]] },
  nids: { pts: [[2452, -2882], [2526, -2886], [2489, -2840]] }
}
var SIEGE_VERS = ['au sud', 'au sud-ouest', 'à l\'ouest', 'au nord-ouest', 'au nord', 'au nord-est', 'à l\'est', 'au sud-est']

// « 42 m au sud-est » : la boussole en haut de l'écran donne les points cardinaux
function siegeVers(p, x, z) {
  var dx = x - p.x, dz = z - p.z
  var a = Math.atan2(-dx, dz) * 180 / Math.PI   // 0 = sud, 90 = ouest
  return Math.round(Math.sqrt(dx * dx + dz * dz)) + ' m ' + SIEGE_VERS[((Math.round(a / 45) % 8) + 8) % 8]
}

function siegeAffichage(ctx, x, y, z, nbt) {
  ctx.server.runCommandSilent('execute in minecraft:overworld run summon block_display ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + z.toFixed(2) + ' ' + nbt)
}

function siegeProjecteurPoser(ctx, i, pt, allume) {
  var tags = 'Tags:["atheria_live","' + ctx.marque + '","siege_proj","siege_proj_' + i + '"]'
  ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_proj_' + i + ']')
  // éteint, il reste lisible dans le noir ; allumé, il éclaire vraiment (lumière posée comme une fusée, sans fumée)
  var lum = 'brightness:{sky:' + (allume ? 15 : 9) + ',block:' + (allume ? 15 : 9) + '},'
  if (allume) siegeFusee(ctx, pt.x + 1, pt.z + 1, 45 * 60, true)
  var tr = (sx, sy, sz, ty) => 'transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[' + (-sx / 2) + 'f,' + ty + 'f,' + (-sz / 2) + 'f],scale:[' + sx + 'f,' + sy + 'f,' + sz + 'f]}'
  siegeAffichage(ctx, pt.x, pt.y, pt.z, '{block_state:{Name:"minecraft:blast_furnace",Properties:{facing:"north",lit:"' + (allume ? 'true' : 'false') + '"}},' + tr(0.9, 0.9, 0.9, 0) + ',view_range:3f,' + lum + tags + '}')
  siegeAffichage(ctx, pt.x, pt.y, pt.z, '{block_state:{Name:"minecraft:iron_bars"},' + tr(0.5, 1.6, 0.5, 0.9) + ',view_range:3f,' + lum + tags + '}')
  siegeAffichage(ctx, pt.x, pt.y, pt.z, '{block_state:{Name:"minecraft:redstone_lamp",Properties:{lit:"' + (allume ? 'true' : 'false') + '"}},' + tr(0.8, 0.8, 0.8, 2.5) + ',Glowing:1b,glow_color_override:' + (allume ? 16777130 : 16733525) + ',view_range:4f,' + (allume ? 'brightness:{sky:15,block:15},' : '') + tags + '}')
  // allumé : un faisceau monte dans la nuit, visible de tout le faubourg
  if (allume) siegeAffichage(ctx, pt.x, pt.y, pt.z, '{block_state:{Name:"minecraft:white_stained_glass"},' + tr(0.3, 26, 0.3, 3.3) + ',brightness:{sky:15,block:15},view_range:6f,' + tags + '}')
}

function siegeCaissePoser(ctx, i, pt) {
  ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_caisse_' + i + ']')
  siegeAffichage(ctx, pt.x, pt.y, pt.z, '{block_state:{Name:"minecraft:barrel",Properties:{facing:"up",open:"false"}},Glowing:1b,glow_color_override:5635925,view_range:4f,' +
    'transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.45f,0f,-0.45f],scale:[0.9f,0.9f,0.9f]},Tags:["atheria_live","' + ctx.marque + '","siege_caisse","siege_caisse_' + i + '"]}')
}

// les trois nids de la vague 5 (posés à la présentation, pour que la caméra en montre un) ; rend l'identifiant du premier
function siegeNidsPoser(ctx) {
  var d = ctx.d, level = ctx.server.overworld(), premier = null, n = siegeEffectif(ctx)
  d.nids = []
  SIEGE_MISSIONS.nids.pts.forEach((pt, i) => {
    var pos = siegeSol(level, pt[0], pt[1], 4) || [pt[0] + 0.5, 66, pt[1] + 0.5]
    var m = siegeCreer(ctx, 'spore:hivetumor', pos, ['siege_nid', 'siege_nid_' + i], true)
    d.nids.push({ x: pos[0], y: pos[1], z: pos[2], etat: m ? 0 : 2 })
    if (!m) return
    var pv = Math.min(400, 110 + 30 * n)
    ctx.server.runCommandSilent('data merge entity ' + m.uuid + ' {Glowing:1b,attributes:[{id:"minecraft:generic.max_health",base:' + pv + '.0d}],Health:' + pv + '.0f}')
    if (!premier) premier = String(m.uuid)
  })
  return premier
}

function siegeMissionDebut(ctx, cle) {
  var d = ctx.d, level = ctx.server.overworld(), M = SIEGE_MISSIONS[cle]
  d.mission = { cle: cle, t: ctx.secondes, pose: false, faits: 0, pts: [] }
  if (cle == 'nids') { d.mission.pts = d.nids || []; return }
  M.pts.forEach(pt => {
    var pos = siegeSol(level, pt[0], pt[1], 4) || [pt[0] + 0.5, 66, pt[1] + 0.5]
    d.mission.pts.push({ x: pos[0], y: pos[1], z: pos[2], etat: 0, prog: 0, qui: [] })
  })
}

// la mission arrive six secondes après le début de la vague : une seule consigne à la fois
function siegeMissionPoser(ctx) {
  var d = ctx.d, ms = d.mission, joueurs = siegeJoueurs(ctx)
  ms.pose = true
  if (ms.cle == 'refugies') {
    ms.suit = {}; ms.loin = {}; ms.sauves = 0; ms.perdus = 0
    ms.pts.forEach((pt, g) => {
      for (var i = 0; i < SIEGE_MISSIONS.refugies.n; i++)
        ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + (pt.x + i - 1) + ' ' + pt.y + ' ' + pt.z + ' summon easy_npc:humanoid run data merge entity @s ' + portesRefugieSnbt(ctx, g, i))
      pt.etat = 1
    })
    // Les réfugiés ne peuvent pas mourir (une escorte qui perd ses protégés en trois secondes n'amuse personne) : le danger est
    // pour celui qui les escorte, et ils se figent de peur dès qu'un infecté est à quatre blocs d'eux. Il faut leur ouvrir la route.
    ctx.server.runCommandSilent('execute as @e[tag=' + ctx.marque + ',tag=atheria_refugie] run attribute @s minecraft:generic.max_health base set 40')
    ctx.server.runCommandSilent('execute as @e[tag=' + ctx.marque + ',tag=atheria_refugie] run data merge entity @s {Invulnerable:1b,Health:40f}')
    ctx.server.runCommandSilent('effect give @e[tag=' + ctx.marque + ',tag=atheria_refugie] minecraft:glowing 600 0 true')
    ctx.banniere('fin', 'Mission', 'Des réfugiés sur la route', '2 familles arrivent, l\'une par le sud de la RN1, l\'autre par la rue de l\'est. Rejoins-les : elles te suivront jusqu\'à la porte.', joueurs)
  }
  if (ms.cle == 'projecteurs') {
    ms.pts.forEach((pt, i) => siegeProjecteurPoser(ctx, i, pt, false))
    ctx.banniere('fin', 'Mission', 'Rallumer les projecteurs', '3 projecteurs de la PAF sont éteints dans le faubourg. Reste près de chacun une dizaine de secondes : il révèle les infectés dans le noir.', joueurs)
  }
  if (ms.cle == 'caisses') {
    ms.pts.forEach((pt, i) => siegeCaissePoser(ctx, i, pt))
    ctx.banniere('fin', 'Mission', 'Les caisses de munitions', '3 caisses de la PAF sont restées dans le faubourg. Marche sur une caisse pour la prendre et ramène-la à la porte : chacune arme une frappe de mortier.', joueurs)
  }
  if (ms.cle == 'nids')
    ctx.banniere('fin', 'Mission', 'Détruire les 3 nids', 'Les nids brillent dans le faubourg. Tant qu\'il en reste un, les infectés reviennent. Quitte la porte et va les détruire.', joueurs)
  joueurs.forEach(p => { SIEGE_VIF.recent[p.username] = Date.now() + 9000 })
}

// la vague ne peut pas finir tant que la mission l'exige (les nids)
// La vague ne se termine pas tant que les nids vivent. Pour les autres missions, si quelqu'un est en plein geste quand le dernier
// infecté tombe (réfugiés en route, caisse sur le dos, projecteur en cours de rallumage), on lui laisse 45 secondes pour finir.
function siegeMissionBloque(ctx) {
  var ms = ctx.d.mission
  if (!ms) return false
  if (ms.cle == 'nids') return ms.pts.some(pt => pt.etat == 0)
  if (!ms.pose) return false
  var geste = ms.cle == 'refugies' ? Object.keys(ms.suit || {}).length > 0
    : ms.cle == 'caisses' ? ms.pts.some(pt => pt.etat == 1)
    : ms.cle == 'projecteurs' ? ms.pts.some(pt => pt.etat != 2 && pt.prog > 0) : false
  if (!geste) { ms.sursis = 0; return false }
  ms.sursis = (ms.sursis || 0) + 1
  return ms.sursis <= 45
}

function siegeMissionTick(ctx, mobs) {
  var d = ctx.d, ms = d.mission, t = ctx.secondes - ms.t, level = ctx.server.overworld()
  if (!ms.pose) { if (t >= 6) siegeMissionPoser(ctx); return }
  var joueurs = siegeJoueurs(ctx).filter(p => !siegeEnCine(p))
  var pres = (pt, r) => joueurs.filter(p => (p.x - pt.x) * (p.x - pt.x) + (p.z - pt.z) * (p.z - pt.z) <= r * r && Math.abs(p.y - pt.y) < 4)

  if (ms.cle == 'refugies') {
    ms.pts.forEach((pt, g) => {
      if (pt.etat != 1) return
      var refs = siegeEntites(ctx, 'atheria_refugie_' + g)
      if (!refs.some(r => !r.tags.contains('siege_sauve'))) {
        pt.etat = 2
        delete ms.suit[g]
        return
      }
      var chef = ms.suit[g] ? ctx.trouver(ms.suit[g]) : null
      if (chef && !chef.isAlive()) chef = null
      if (!chef) {
        delete ms.suit[g]
        // personne ne les a rejoints : ils appellent, ils regardent derrière eux
        if (t % 4 == g) refs.forEach((r, i) => { if (Math.random() < 0.6) { var ga = SIEGE_GESTES.refugieAttend[(i + t) % SIEGE_GESTES.refugieAttend.length]; siegeGeste(r, ga[0], ga[1], i * 6) } })
        joueurs.forEach(p => {
          if (ms.suit[g] || !refs.some(r => r.distanceTo(p) <= 6)) return
          ms.suit[g] = p.username; ms.loin[g] = 0
          siegeActif(ctx, p)
          ctx.action(p, 'minecraft:lead', refs.length + ' réfugiés te suivent. Ramène-les à la porte du district.', 'vert')
          SIEGE_VIF.recent[p.username] = Date.now() + 5000
        })
        return
      }
      var dist = Math.min.apply(null, refs.map(r => r.distanceTo(chef)))
      if (dist > 40) {
        ms.loin[g] = (ms.loin[g] || 0) + 1
        if (ms.loin[g] >= 15) {
          ctx.action(chef, 'minecraft:lead', 'Tu as perdu tes réfugiés. Ils attendent là où tu les as laissés.', 'rouge'); delete ms.suit[g]
        }
        return
      }
      ms.loin[g] = 0
      siegeActif(ctx, chef)
      var figes = 0
      refs.forEach(r => {
        if (r.tags.contains('siege_sauve')) return
        var dx = r.x - SIEGE.porte[0], dz = r.z - SIEGE.porte[2]
        if (dx * dx + dz * dz <= 100 || siegeDansMurs(level, r.x, r.z)) {
          // arrivé : il remercie d'un geste, puis passe la porte
          r.addTag('siege_sauve')
          try { r.getNavigation().stop() } catch (e) { }
          var merci = SIEGE_GESTES.refugieSauve[ms.sauves % SIEGE_GESTES.refugieSauve.length]
          siegeGeste(r, merci[0], merci[1], 0)
          ctx.server.scheduleInTicks(44, () => { try { r.discard() } catch (e) { } })
          ms.sauves++
          var f = siegeActif(ctx, chef)
          f.sauves++
          siegePoints(ctx, chef, SIEGE.points.refugie)
          ctx.action(chef, 'minecraft:lead', 'Un réfugié est à l\'abri : +' + SIEGE.points.refugie + ' points.', 'vert')
          SIEGE_VIF.recent[chef.username] = Date.now() + 3500
          return
        }
        var peur = mobs.some(m => !m.tags.contains('siege_nid') && (m.x - r.x) * (m.x - r.x) + (m.z - r.z) * (m.z - r.z) < 20 && Math.abs(m.y - r.y) < 4)
        if (peur) { figes++; try { r.getNavigation().stop() } catch (e) { }; if (t % 3 == 0) { var gp = SIEGE_GESTES.refugiePeur[Math.floor(Math.random() * SIEGE_GESTES.refugiePeur.length)]; siegeGeste(r, gp[0], gp[1], 0) } }
        else if (r.distanceTo(chef) > 3) try { r.getNavigation().moveTo(chef, 1.3) } catch (e) { }
      })
      if (figes && t % 4 == 0) {
        ctx.action(chef, 'minecraft:lead', 'Tes réfugiés n\'osent plus avancer : abats les infectés autour d\'eux.', 'rouge')
        SIEGE_VIF.recent['' + chef.username] = Date.now() + 3500
      }
    })
    if (ms.pts.every(pt => pt.etat == 2) && !ms.dit) {
      ms.dit = true
      var total = ms.pts.length * SIEGE_MISSIONS.refugies.n
      siegeRadio(ctx, ms.sauves + ' réfugiés sur ' + total + ' sont à l\'abri dans Longoni.' + (ms.sauves >= 4 ? ' La PAF vous envoie des soins devant la porte.' : ''))
      if (ms.sauves >= 4) siegeBonusLacher(ctx, SIEGE.porte[0] + 0.5, 66, SIEGE.porte[2] + 9.5, 'soins')
    }
    return
  }

  if (ms.cle == 'projecteurs') {
    ms.pts.forEach((pt, i) => {
      if (pt.etat == 2) {
        if (t % 2 == 0) ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + pt.x + ' ' + pt.y + ' ' + pt.z + ' run effect give @e[tag=' + ctx.marque + ',tag=atheria_siege_mob,distance=..' + (ms.faits >= ms.pts.length ? 120 : 46) + '] minecraft:glowing 4 0 true')
        return
      }
      var la = pres(pt, 4.5).filter(p => p.y <= SIEGE.yPerche)
      if (!la.length) return
      var gene = mobs.some(m => (m.x - pt.x) * (m.x - pt.x) + (m.z - pt.z) * (m.z - pt.z) < 25)
      if (!gene) pt.prog += Math.min(2, la.length)
      la.forEach(p => {
        if (pt.qui.indexOf(p.username) < 0) pt.qui.push(p.username)
        ctx.action(p, 'minecraft:redstone_lamp', gene ? 'Des infectés sont trop près : dégage le projecteur.' : 'Rallumage du projecteur, reste à côté.', gene ? 'rouge' : 'ambre', Math.min(1, pt.prog / SIEGE_MISSIONS.projecteurs.sec))
        SIEGE_VIF.recent[p.username] = Date.now() + 2500
      })
      if (pt.prog < SIEGE_MISSIONS.projecteurs.sec) return
      pt.etat = 2; ms.faits++
      siegeProjecteurPoser(ctx, i, pt, true)
      pt.qui.forEach(nom => { var p = ctx.trouver(nom); if (!p) return; var f = siegeActif(ctx, p); f.proj++; siegePoints(ctx, p, SIEGE.points.projecteur) })
      ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + pt.x + ' ' + pt.y + ' ' + pt.z + ' run playsound minecraft:block.beacon.activate player @a[distance=..80] ~ ~ ~ 3 1.2 0.2')
      if (ms.faits >= ms.pts.length) {
        d.doubleJusqua = ctx.secondes + 30
        siegeRadio(ctx, 'Plein feu : les 3 projecteurs sont rallumés. On les voit tous. Points doublés pendant 30 secondes.')
      } else siegeRadio(ctx, 'Projecteur rallumé par ' + pt.qui.join(', ') + '. ' + ms.faits + ' sur ' + ms.pts.length + '.')
    })
    return
  }

  if (ms.cle == 'caisses') {
    ms.pts.forEach((pt, i) => {
      if (pt.etat == 2) return
      if (pt.etat == 0) {
        var la = pres(pt, 1.7).filter(p => !p.tags.contains('atheria_siege_porteur') && p.y <= SIEGE.yPerche)
        if (!la.length) return
        var p = la[0]
        pt.etat = 1; pt.porteur = p.username
        p.addTag('atheria_siege_porteur')
        siegeActif(ctx, p)
        ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_caisse_' + i + ']')
        ctx.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.barrel.open player @s ~ ~ ~ 1 0.8')
        ctx.action(p, 'minecraft:barrel', 'Tu portes une caisse de munitions. Ramène-la à la porte du district, ' + siegeVers(p, SIEGE.porte[0], SIEGE.porte[2]) + '.', 'vert')
        SIEGE_VIF.recent[p.username] = Date.now() + 5000
        return
      }
      var porteur = ctx.trouver(pt.porteur)
      if (!porteur || !porteur.isAlive() || !porteur.tags.contains('atheria_siege_porteur') || !siegeDansChamp(porteur.x, porteur.z)) {
        // porteur tombé, parti ou déconnecté : la caisse retourne où elle était
        if (porteur) porteur.removeTag('atheria_siege_porteur')
        pt.etat = 0; pt.porteur = null
        siegeCaissePoser(ctx, i, pt)
        return
      }
      siegeActif(ctx, porteur)
      ctx.server.runCommandSilent('effect give ' + porteur.username + ' minecraft:slowness 2 0 true')
      ctx.server.runCommandSilent('effect give ' + porteur.username + ' minecraft:glowing 2 0 true')
      var dx = porteur.x - SIEGE.porte[0], dz = porteur.z - SIEGE.porte[2]
      if (dx * dx + dz * dz <= 100) {
        pt.etat = 2; ms.faits++
        porteur.removeTag('atheria_siege_porteur')
        var f = siegeFiche(d, porteur.username)
        f.caisses++
        siegePoints(ctx, porteur, SIEGE.points.caisse)
        joueurs.forEach(q => siegeMunitions(q, 2))
        var obus = siegeMortier(ctx, porteur.username)
        siegeRadio(ctx, 'Caisse livrée par ' + porteur.username + ' (' + ms.faits + ' sur ' + ms.pts.length + ') : munitions pour tous' + (obus ? ', et les mortiers de la PAF tirent.' : '.'))
        SIEGE_VIF.recent[porteur.username] = Date.now() + 3500
        return
      }
      if (t % 6 == 0) { ctx.action(porteur, 'minecraft:barrel', 'Caisse de munitions : la porte du district est à ' + siegeVers(porteur, SIEGE.porte[0], SIEGE.porte[2]) + '.', 'vert'); SIEGE_VIF.recent[porteur.username] = Date.now() + 3500 }
    })
    return
  }

  if (ms.cle == 'nids') {
    var vivants = siegeEntites(ctx, 'siege_nid'), vague = SIEGE_VAGUES[d.v], n = siegeEffectif(ctx)
    var plafond = siegePlafond(n)
    ms.pts.forEach((pt, i) => {
      if (pt.etat != 0) return
      var nid = null
      vivants.forEach(m => { if (m.tags.contains('siege_nid_' + i)) nid = m })
      if (!nid) { pt.etat = 2; return }   // disparu sans avoir été abattu
      // chaque nid vivant relâche deux infectés toutes les dix secondes
      if (t % 10 == 3 + i && mobs.length < plafond) for (var k = 0; k < 2; k++) {
        var pos = siegeSol(level, pt.x, pt.z, 5)
        if (pos) siegeCreer(ctx, siegeTirage(vague.types), pos, ['siege_c_sud'])
      }
    })
  }
}

function siegeNidMort(ctx, m, p) {
  var d = ctx.d, ms = d.mission
  if (!ms || ms.cle != 'nids') return
  ms.pts.forEach((pt, i) => {
    if (!m.tags.contains('siege_nid_' + i) || pt.etat != 0) return
    pt.etat = 2; ms.faits++
    var reste = ms.pts.filter(q => q.etat == 0).length
    if (p && p.isPlayer()) siegeFiche(d, p.username).nids++
    siegeRadio(ctx, (p && p.isPlayer() ? 'Nid détruit par ' + p.username + '. ' : 'Un nid est détruit. ') + (reste ? 'Il en reste ' + reste + '.' : 'C\'était le dernier : finissez ceux qui restent.'))
    siegeBonusLacher(ctx, pt.x, pt.y, pt.z, true)
    siegeSon(ctx, 'minecraft:entity.zombie_villager.cure', 1, 0.5)
  })
}

// ce que la mission dit au joueur dans sa ligne de situation ; faux s'il n'y a rien à dire
function siegeMissionStatut(ctx, p) {
  var ms = ctx.d.mission
  if (!ms || !ms.pose) return false
  var proche = (liste) => { var b = null, bd = 1e9; liste.forEach(pt => { var dd = (pt.x - p.x) * (pt.x - p.x) + (pt.z - p.z) * (pt.z - p.z); if (dd < bd) { bd = dd; b = pt } }); return b }
  if (ms.cle == 'refugies') {
    var libres = ms.pts.filter((pt, g) => pt.etat == 1 && !ms.suit[g])
    if (!libres.length) return false
    var r = proche(libres)
    ctx.action(p, 'minecraft:lead', 'Des réfugiés attendent à ' + siegeVers(p, r.x, r.z) + '.', 'ambre')
    return true
  }
  if (ms.cle == 'projecteurs') {
    var eteints = ms.pts.filter(pt => pt.etat != 2)
    if (!eteints.length) return false
    var e = proche(eteints)
    ctx.action(p, 'minecraft:redstone_lamp', 'Projecteur éteint à ' + siegeVers(p, e.x, e.z) + ' (' + ms.faits + ' sur ' + ms.pts.length + ' rallumés).', 'ambre')
    return true
  }
  if (ms.cle == 'caisses') {
    if (p.tags.contains('atheria_siege_porteur')) return true
    var sol = ms.pts.filter(pt => pt.etat == 0)
    if (!sol.length) return false
    var c = proche(sol)
    ctx.action(p, 'minecraft:barrel', 'Caisse de munitions à ' + siegeVers(p, c.x, c.z) + ' (' + ms.faits + ' sur ' + ms.pts.length + ' livrées).', 'ambre')
    return true
  }
  if (ms.cle == 'nids') {
    var nids = ms.pts.filter(pt => pt.etat == 0)
    if (!nids.length) return false
    var n = proche(nids)
    ctx.action(p, 'minecraft:nether_wart_block', 'Nid à ' + siegeVers(p, n.x, n.z) + '. Il en reste ' + nids.length + '.', 'rouge')
    return true
  }
  return false
}

function siegeMissionFin(ctx) {
  var d = ctx.d, ms = d.mission
  if (!ms) return
  ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_proj]')
  ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_caisse]')
  ctx.server.overworld().getEntities().forEach(m => { if (m.tags.contains(ctx.marque) && (m.tags.contains('atheria_refugie') || m.tags.contains('siege_nid'))) m.discard() })
  ctx.server.players.forEach(p => p.removeTag('atheria_siege_porteur'))
  d.mission = null
}

// ---------- le boss : l'Obusier ----------
// 19/12 (Mika : dans son film, « l'Obusier est invisible ») : un client ne reçoit l'Obusier qu'à moins de 80 blocs de son
// joueur (portée fixée par son mod), et il attend à 60 blocs du pied de la porte. Derrière la porte, on filmait une avenue
// vide, puis on tirait sur un boss qu'on ne voyait pas. Le jeu suit une monture aussi loin que le plus lointain de ses
// passagers : un affichage vide posé sur lui (rien à voir, rien à toucher, portée 160 blocs) le montre à toute la porte.
function siegeBossVuDeLoin(ctx, boss) {
  var u = String(boss.uuid), s = ctx.server
  s.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_boss_vu]')
  s.runCommandSilent('execute in minecraft:overworld positioned ' + boss.x + ' ' + boss.y + ' ' + boss.z + ' run summon minecraft:block_display ~ ~ ~ {Tags:["atheria_live","' + ctx.marque + '","siege_boss_vu"]}')
  s.runCommandSilent('execute in minecraft:overworld positioned ' + boss.x + ' ' + boss.y + ' ' + boss.z + ' run ride @e[type=minecraft:block_display,tag=siege_boss_vu,distance=..2,limit=1,sort=nearest] mount ' + u)
}

function siegeBossDebut(ctx) {
  var d = ctx.d
  d.boss = { bouclier: true, seuils: [0.66, 0.33], perdu: 0, pv: d.bossPv || 500, x: 2489.5, y: 66, z: -2871.5, escortes: 0 }
  d.bossMort = false
  siegeBossEscorte(ctx)
}

function siegeBossTrouver(mobs) {
  for (var i = 0; i < mobs.length; i++) if (mobs[i].tags.contains('siege_boss')) return mobs[i]
  return null
}

function siegeBossEscorte(ctx) {
  var d = ctx.d, b = d.boss, level = ctx.server.overworld(), vague = SIEGE_VAGUES[d.v]
  var n = Math.min(16, 5 + 2 * siegeEffectif(ctx)), faits = 0
  for (var essai = 0; essai < n * 4 && faits < n; essai++) {
    var a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 7
    var pos = siegeSol(level, b.x + Math.cos(a) * r, b.z + Math.sin(a) * r, 1)
    if (pos && siegeCreer(ctx, siegeTirage(vague.types), pos, ['siege_escorte', 'siege_c_sud'])) faits++
  }
  b.bouclier = true; b.escortes++
  ctx.server.runCommandSilent('tag @e[tag=' + ctx.marque + ',tag=siege_boss] add siege_bouclier')
  ctx.server.runCommandSilent('effect clear @e[tag=' + ctx.marque + ',tag=siege_boss] minecraft:glowing')
  ctx.server.runCommandSilent('effect give @e[tag=' + ctx.marque + ',tag=siege_escorte] minecraft:glowing 900 0 true')
  if (b.escortes > 1) {
    ctx.banniere('danger', 'L\'Obusier', 'Une nouvelle escorte', 'Il appelle ' + faits + ' infectés autour de lui. Tant qu\'ils vivent, rien ne l\'entame.', siegeJoueurs(ctx))
    siegeSon(ctx, 'minecraft:entity.warden.roar', 2, 0.6)
  }
  return faits
}

function siegeBossTick(ctx, mobs) {
  var d = ctx.d, b = d.boss, t = ctx.secondes - d.tPhase
  if (d.bossMort) { siegeFinDebut(ctx, true); return }
  var boss = siegeBossTrouver(mobs)
  if (!boss) {
    // disparu sans être mort (tronçon déchargé, retiré par un autre système) : il revient où il était, avec ses points de vie
    b.perdu++
    if (b.perdu >= 8) {
      b.perdu = 0
      var nb = siegeCreer(ctx, SIEGE.boss, [b.x, b.y, b.z], ['siege_boss', 'siege_c_sud'].concat(b.bouclier ? ['siege_bouclier'] : []))
      if (nb) siegeBossVuDeLoin(ctx, nb)
      if (nb) ctx.server.runCommandSilent('data merge entity ' + nb.uuid + ' {attributes:[{id:"minecraft:generic.max_health",base:' + (d.bossPv || 500) + '.0d}],Health:' + Math.max(20, Math.round(b.pv)) + '.0f}')
    }
    return
  }
  b.perdu = 0
  b.x = Math.round(boss.x * 10) / 10; b.y = Math.round(boss.y * 10) / 10; b.z = Math.round(boss.z * 10) / 10
  b.pv = boss.getHealth()
  var escorte = mobs.filter(m => m.tags.contains('siege_escorte')).length
  b.escorte = escorte
  if (b.bouclier && escorte == 0) {
    b.bouclier = false
    boss.removeTag('siege_bouclier')
    ctx.server.runCommandSilent('effect give @e[tag=' + ctx.marque + ',tag=siege_boss] minecraft:glowing 9999 0 true')
    ctx.banniere('danger', 'L\'Obusier', 'Il est à découvert', 'Son escorte est tombée. Tout le monde tire sur lui, maintenant.', siegeJoueurs(ctx))
    siegeSon(ctx, 'minecraft:block.beacon.deactivate', 2, 0.7)
    siegeGardesGeste(ctx, SIEGE_GESTES.alerte, 1, 30)
  } else if (!b.bouclier && b.seuils.length && b.pv / (d.bossPv || 500) <= b.seuils[0]) {
    b.seuils.shift()
    siegeBossEscorte(ctx)
  }
  // au pied de la porte, il la démolit
  var dx = boss.x - SIEGE.porte[0], dz = boss.z - SIEGE.porte[2]
  if (dx * dx + dz * dz < 18 * 18) siegePorteTouchee(ctx, 2)
  else if (t % 2 == 0) siegeGuider(boss)
  if (t >= SIEGE.bossMaxSec) {
    // garde-fou : au bout de douze minutes, les mortiers de la PAF l'achèvent (personne n'a le coup de grâce)
    siegeRadio(ctx, 'Tous les mortiers sur l\'Obusier. Écartez-vous.')
    boss.removeTag('siege_bouclier')
    ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + b.x + ' ' + b.y + ' ' + b.z + ' run particle minecraft:explosion_emitter ~ ~3 ~ 3 3 3 0 8 force')
    // Sa mort est notée ici, dans l'état de cette seconde. Tué au milieu de la seconde, il passait par le gestionnaire de
    // mort, qui relit l'état enregistré, y note la mort et l'écrit ; puis cette seconde réécrivait le sien par-dessus et
    // la mort était oubliée : l'Obusier revenait toutes les 9 s, était achevé de nouveau, et l'attaque ne finissait plus.
    // Sans l'étiquette, le gestionnaire de mort ne le compte pas une 2e fois.
    boss.removeTag('atheria_siege_mob')
    boss.kill()
    if (boss.isAlive()) boss.discard()
    siegeBossMort(ctx, null)
  }
}

function siegeBossStatut(ctx, p) {
  var d = ctx.d, b = d.boss
  if (!b) return
  // entre la mort du dernier de l'escorte et la bannière « à découvert » (une seconde), pas de ligne « encore 0 »
  if (b.bouclier && !(b.escorte > 0)) return
  if (b.bouclier) ctx.action(p, 'minecraft:shield', 'L\'Obusier est protégé : encore ' + b.escorte + (b.escorte > 1 ? ' infectés' : ' infecté') + ' de son escorte, ' + (b.escorte > 1 ? 'ils brillent.' : 'il brille.'), 'rouge')
  else ctx.action(p, 'minecraft:iron_sword', 'L\'Obusier est à découvert : tire.', 'vert', Math.max(0, Math.min(1, b.pv / (d.bossPv || 500))))
}

function siegeBossMort(ctx, p) {
  var d = ctx.d
  if (d.bossMort) return
  d.bossMort = true
  ctx.server.runCommandSilent('kill @e[tag=' + ctx.marque + ',tag=siege_boss_vu]')
  siegeRetirerBombes(ctx)
  ctx.etat.inscrits.forEach(k => ctx.score(k, 100))
  if (p && p.isPlayer()) siegeMedaille(ctx, p, 'coup_de_grace', 'Médaille « Coup de grâce » : c\'est toi qui as achevé l\'Obusier.')
  // (la mort du dragon dure 18 s, 26 s à la hauteur 0,7 : elle grondait sous tout le film de victoire et 8 s après)
  siegeSon(ctx, 'minecraft:entity.warden.death', 1.2, 0.6)
}
