// Atheria - la boutique d'Eniy en bons CAF (Mika 22/11, mécanique validée : « Eniy achète le butin et vend du matériel ; les prix changent chaque semaine »).
// Le dialogue d'Eniy (kubejs/data/atheria/atheria_dialogues/eniy.json) lance : /atheria_eniy <joueur> tarifs | acheter <article> | vendre
//  - les prix varient chaque lundi (heure de La Réunion) de -25 % à +25 %, et un article de la semaine est à -40 % ;
//  - chaque semaine, Eniy recherche une marchandise : il la rachète deux fois plus cher ;
//  - les articles s'ouvrent selon le stade du joueur (atheria-bestiaire, tableau atheria_stade) : un débutant ne peut pas acheter un fusil ;
//  - le rayon « Outils » fait découvrir des mods du pack (cuisine, Create, sacs, couchage).
// Lot de gameplay 2 (Mika 27/11 : « boutique Ali Baba, objets vendus seulement chez lui, prix qui montent plus on
// achète, ruptures de stock, Eniy se réapprovisionne une fois par semaine », 30/11 : lancé) :
//  - chaque article a un stock pour tout le serveur, remis à neuf chaque lundi (annonce radio) ;
//  - son prix monte à mesure qu'il part : jusqu'à +50 % quand il ne reste presque plus rien ;
//  - chaque joueur a une limite d'achats par article et par semaine ;
//  - les articles « exclusifs » ne se trouvent nulle part ailleurs (retirés des coffres et des recettes, plus bas).
var ENIY_ARTICLES = [
  // [clé, nom, objet à donner (syntaxe /give), nombre, prix de base, stade mini, rayon,
  //  stock de la semaine (tout le serveur), limite par joueur et par semaine, exclusif « Ali Baba » (vendu seulement ici)]
  // Élargi le 20/12 (Mika : « élargir le catalogue tout en gardant l'équilibre ») : 28 -> 48 articles. Les nouveaux sont du
  // confort, des découvertes de mods et des calibres en plus ; un seul pistolet, au stade 2, 3 par semaine pour tout le serveur.
  ['ration', 'Ration de la PAF', 'atheria:ration', 2, 5, 1, 'survie', 60, 10, false],
  ['filtre', 'Filtre à charbon', 'atheria:filtre', 2, 6, 1, 'survie', 40, 8, false],
  ['essence', 'Bidon d\'essence', 'atheria:bidon_essence', 1, 8, 1, 'survie', 30, 4, false],
  ['fusee', 'Fusée éclairante', 'atheria:fusee_eclairante', 2, 6, 1, 'survie', 20, 4, false],
  ['chocolat', 'Chocolat de Dubaï « artisanal »', 'atheria:chocolat_dubai', 1, 40, 1, 'survie', 3, 1, true],
  ['gourde', 'Gourde militaire', 'thirstcanteen:military_bottle', 1, 7, 1, 'survie', 15, 1, false],
  ['lampe', 'Lampe torche', 'flashlight:flashlight', 1, 7, 1, 'survie', 12, 1, false],
  ['pile', 'Piles de lampe (x2)', 'flashlight:battery', 2, 3, 1, 'survie', 30, 4, false],
  ['siphon', 'Kit de siphon', 'atheria:kit_siphon', 1, 4, 2, 'survie', 12, 2, false],
  ['bandage', 'Bandages', 'firstaid:bandage', 3, 4, 1, 'soins', 40, 8, false],
  ['pansement', 'Pansements', 'firstaid:plaster', 3, 3, 1, 'soins', 40, 8, false],
  ['trousse', 'Trousse de soins', 'atheria:trousse_soins', 1, 10, 1, 'soins', 20, 3, false],
  ['antifongique', 'Antifongique', 'atheria:antifongique', 1, 12, 2, 'soins', 12, 2, false],
  ['morphine', 'Morphine', 'firstaid:morphine', 1, 15, 3, 'soins', 8, 2, false],
  ['adrenaline', 'Injecteur d\'adrénaline', 'firstaid:adrenaline_injector', 1, 10, 3, 'soins', 8, 2, false],
  ['defibrillateur', 'Défibrillateur', 'firstaid:defibrillator', 1, 14, 3, 'soins', 4, 1, false],
  ['stimpack', 'Stimpack militaire', 'militaristic_armor:stimpack', 1, 25, 4, 'soins', 5, 1, true],
  ['couteau', 'Couteau de combat', 'militaristic_armor:combat_knife', 1, 2, 1, 'armes', 15, 1, false],
  ['9mm', 'Munitions 9 mm (x20)', 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]', 20, 12, 2, 'armes', 30, 5, false],
  ['12g', 'Cartouches calibre 12 (x10)', 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:12g"}]', 10, 14, 2, 'armes', 25, 4, false],
  ['45acp', 'Munitions .45 (x20)', 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:45acp"}]', 20, 12, 2, 'armes', 25, 4, false],
  ['pistolet', 'Pistolet Glock 17', 'tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:glock_17",GunCurrentAmmoCount:17,HasBulletInBarrel:1b}]', 1, 34, 2, 'armes', 3, 1, false],
  ['556', 'Munitions 5,56 mm (x20)', 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:556x45"}]', 20, 22, 3, 'armes', 15, 3, false],
  ['762', 'Munitions 7,62 mm (x20)', 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:762x39"}]', 20, 15, 3, 'armes', 15, 3, false],
  ['viseur', 'Viseur point rouge', 'tacz:attachment[minecraft:custom_data={AttachmentId:"tacz:sight_t1"}]', 1, 8, 3, 'armes', 6, 1, false],
  ['308', 'Munitions .308 (x10)', 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:308"}]', 10, 26, 4, 'armes', 10, 2, false],
  ['grenade', 'Grenade à fragmentation', 'tacz_tactical_breaching:frag_grenade', 1, 30, 4, 'armes', 6, 1, false],
  ['silencieux', 'Silencieux', 'tacz:attachment[minecraft:custom_data={AttachmentId:"tacz:muzzle_silencer_mirage"}]', 1, 18, 4, 'armes', 3, 1, false],
  ['masque', 'Masque à gaz', 'tacz_tactical_breaching:gas_mask', 1, 35, 2, 'equipement', 6, 1, false],
  ['casque', 'Casque camo forêt', 'fracturepoint:iz_helmet_forest', 1, 30, 2, 'equipement', 6, 1, false],
  ['rangers', 'Rangers camo forêt', 'fracturepoint:iz_boots_forest', 1, 36, 2, 'equipement', 6, 1, false],
  ['gilet', 'Gilet porte-plaques camo forêt', 'fracturepoint:iz_chestplate_forest', 1, 45, 3, 'equipement', 4, 1, false],
  ['jambieres', 'Pantalon renforcé camo forêt', 'fracturepoint:iz_leggings_forest', 1, 40, 3, 'equipement', 4, 1, false],
  ['plaque', 'Plaque kevlar niveau IIIA', 'fracturepoint:kevlar_plate_level_iiia', 1, 40, 3, 'equipement', 4, 1, false],
  ['filtre_militaire', 'Filtre militaire de masque', 'tacz_tactical_breaching:military_filter', 1, 16, 3, 'equipement', 8, 2, false],
  ['vision', 'Lunettes de vision nocturne simples', 'fracturepoint:simple_nvg_goggles', 1, 120, 4, 'equipement', 2, 1, true],
  ['batterie', 'Batterie de vision nocturne', 'fracturepoint:nvg_battery', 1, 20, 4, 'equipement', 6, 2, false],
  ['marmite', 'Marmite', 'farmersdelight:cooking_pot', 1, 15, 1, 'outils', 5, 1, false],
  ['sac', 'Sac à dos', 'sophisticatedbackpacks:backpack', 1, 20, 1, 'outils', 8, 1, false],
  ['couchage', 'Sac de couchage', 'comforts:sleeping_bag_brown', 1, 10, 1, 'outils', 10, 1, false],
  ['poele', 'Poêle', 'farmersdelight:skillet', 1, 4, 1, 'outils', 8, 1, false],
  ['graines', 'Graines de tomate (x4)', 'farmersdelight:tomato_seeds', 4, 1, 1, 'outils', 20, 2, false],
  ['coffre', 'Coffre-fort personnel', 'minecraft:ender_chest', 1, 60, 2, 'outils', 4, 1, false],
  ['manivelle', 'Manivelle', 'create:hand_crank', 1, 12, 2, 'outils', 10, 2, false],
  ['engrenage', 'Engrenages Create (x4)', 'create:cogwheel', 4, 12, 2, 'outils', 20, 3, false],
  ['cle_meca', 'Clé de mécano', 'mts:mts.wrench', 1, 4, 2, 'outils', 8, 1, false],
  ['jerrican', 'Jerrican vide', 'mts:mts.jerrycan', 1, 10, 2, 'outils', 8, 1, false],
  ['passe', 'Passe-partout d\'Eniy', 'atheria:passe_eniy', 1, 150, 3, 'outils', 2, 1, true]
]
var ENIY_RAYONS = { survie: 'Survie', soins: 'Soins', armes: 'Armes et munitions', equipement: 'Équipement', outils: 'Outils' }
// Ce qu'Eniy rachète : [objet, nom, prix pour un lot, taille du lot, motif de la famille, utile]
// utile (27/12) : le joueur s'en sert pour fabriquer. « Tout vendre » n'y touche pas, il faut cliquer la ligne.
// Élargi le 27/12 (Mika : « y mettre tout ce que le joueur n'aime pas avoir dans son inventaire »). Les autres marchands
// (atheria_marchands.js) ont la même liste, avec les mêmes colonnes.
var ENIY_RACHAT = [
  ['atheria:echantillon_spore', 'échantillons de spores', 3, 1],
  ['spore:mutated_heart', 'cœurs mutés', 6, 1],
  ['spore:claw_fragment', 'fragments de griffe', 1, 4],
  ['spore:armor_fragment', 'fragments de carapace', 1, 4],
  ['spore:mutated_fiber', 'fibres mutées', 1, 8],
  ['minecraft:rotten_flesh', 'chair avariée', 1, 32],
  // Zamani (atheria_zamani.js, Mika 1/12) : prix selon la rareté. Avec un motif, toutes les espèces comptent ;
  // le premier identifiant sert d'icône dans la boutique.
  ['atheria:trophee_zamani', 'trophées de Zamani', 15, 1],
  ['atheria:sang_zamani', 'fioles de sang de Zamani', 6, 1],
  ['jurassicreborn:amber_mosquito', 'ambres à insecte', 12, 1, /^jurassicreborn:amber_(mosquito|aphid)$/],
  ['jurassicreborn:amber', 'morceaux d\'ambre', 3, 1],
  ['jurassicreborn:bones/tyrannosaurus_skull', 'crânes fossiles', 8, 1, /^jurassicreborn:bones\/.*_skull$/],
  // sans les crânes : ils comptaient dans les 2 lignes, et « os fossiles » les aurait payés 2 bons au lieu de 8
  ['jurassicreborn:bones/velociraptor_claw', 'os fossiles', 2, 1, /^jurassicreborn:bones\/(?!.*_skull$)/],
  ['jurassicreborn:fresh_bones/tyrannosaurus_skull', 'crânes frais de Zamani', 3, 1, /^jurassicreborn:fresh_bones\/.*_skull$/],
  ['jurassicreborn:fresh_bones/velociraptor_claw', 'os frais de Zamani', 1, 2, /^jurassicreborn:fresh_bones\/(?!.*_skull$)/],
  ['jurassicreborn:soft_tissue/soft_tissue_velociraptor', 'tissus et œufs de Zamani', 1, 1, /^jurassicreborn:(soft_tissue|egg)\//, true],
  ['jurassicreborn:meat/meat_triceratops', 'viandes de Zamani', 1, 4, /^jurassicreborn:meat\/meat_/],
  ['minecraft:leather', 'cuirs', 1, 4],
  ['spore:circuit_board', 'circuits d\'infectés', 2, 1, null, true],
  ['spore:compound_plate', 'plaques d\'infectés', 1, 4, null, true],
  ['minecraft:gunpowder', 'poudre à canon', 1, 16, null, true],
  ['minecraft:string', 'ficelle', 1, 16, null, true],
  ['minecraft:bone', 'os ordinaires', 1, 48, null, true],
  ['create_fallout:nuka_caps', 'capsules Nuka', 1, 2],
  // audit 6/12 (Mika : « une utilité à chaque objet ajouté ») : les curiosités et trophées se revendent
  ['atheria:pass_culture_expire', 'Pass Culture expirés', 4, 1],
  ['atheria:puff_eniy', 'Puffs dorés', 25, 1]
]

// Ce que le joueur a d'une ligne de rachat (identifiant exact, ou motif pour toute une famille d'objets)
function atheriaEniyCompterRachat(p, r) {
  if (!r[4]) return atheriaCompter(p, r[0])
  var inv = p.inventory, n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (!st.isEmpty() && r[4].test(String(st.id))) n += st.getCount()
  }
  return n
}

function atheriaEniyRetirerRachat(p, r, combien) {
  if (!r[4]) return atheriaRetirer(p, r[0], combien)
  var inv = p.inventory, reste = combien
  for (var i = 0; i < inv.getContainerSize() && reste > 0; i++) {
    var st = inv.getItem(i)
    if (st.isEmpty() || !r[4].test(String(st.id))) continue
    var k = Math.min(reste, st.getCount())
    st.shrink(k)
    reste -= k
  }
  if (reste < combien) inv.setChanged()
  return combien - reste
}

function atheriaEniySemaine() {
  // semaines commençant le lundi à minuit, heure de La Réunion (UTC+4) ; le 1er janvier 1970 est un jeudi
  return Math.floor((Date.now() + 4 * 3600 * 1000 + 3 * 86400 * 1000) / (7 * 86400 * 1000))
}

// 25/12 : sous Rhino (le moteur des scripts du serveur), charCodeAt renvoie un caractère Java, qui vaut NaN dans un
// calcul : le tirage ne dépendait que de la LONGUEUR du texte. Rejoué dans le serveur : mêmes contrats du jour tous les
// jours pour un joueur (100 % des jours), même promotion et même objet recherché toutes les semaines, mêmes contrats
// d'alliance et mêmes missions chaque semaine. Le code du caractère est lu dans un alphabet (comme
// atheria_vehicules_variete.js), puis un brassage final sépare deux textes qui ne diffèrent que par la fin (le jour, la
// semaine). Multiplication en 2 moitiés de 16 bits, exacte. Vérifié : mêmes valeurs dans le serveur et hors du jeu.
var ENIY_ALPHA = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~'
function atheriaEniyHash(s) {
  var h = 2166136261
  s = String(s)
  for (var i = 0; i < s.length; i++) { h ^= ENIY_ALPHA.indexOf(s.charAt(i)) + 32; h = (h * 16777619) >>> 0 }
  for (var k = 0; k < 3; k++) { h ^= h >>> 15; h = ((h & 65535) * 40503 + ((((h >>> 16) * 40503) & 65535) << 16)) >>> 0 }
  return h / 4294967296
}

function atheriaEniyPromo() {
  var w = atheriaEniySemaine(), siens = ENIY_ARTICLES.filter(a => !a[10])   // [10] : clé d'un autre marchand
  return siens[Math.floor(atheriaEniyHash('promo' + w) * siens.length)][0]
}

function atheriaEniyRecherche() {
  var w = atheriaEniySemaine()
  return ENIY_RACHAT[Math.floor(atheriaEniyHash('rachat' + w) * ENIY_RACHAT.length)][0]
}

// ventes de la semaine, pour tout le serveur : { cle: nombre } (remis à zéro au changement de semaine)
// et ce qu'Eniy a appris : f_<article> facteur de stock, g_<article> facteur de prix, r_<article> réassort du jeudi
var ENIY_SERVEUR = { srv: null }
var ENIY_APPRENTISSAGE_MIN = 10   // ventes de la semaine, tous articles, pour qu'Eniy en tire une leçon
function atheriaEniyVentes(server) {
  server = server || ENIY_SERVEUR.srv
  var pd = server.persistentData, w = atheriaEniySemaine()
  if (!pd.contains('atheria_eniy') || pd.getCompound('atheria_eniy').getInt('semaine') != w) {
    var avant = pd.contains('atheria_eniy'), vieux = avant ? pd.getCompound('atheria_eniy') : null
    var c = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))()
    c.putInt('semaine', w)
    // Eniy ajuste ses commandes à la demande (marché vivant, Mika 16/12 ; règles dans atheria_eco_regles.js) : ce qui est
    // parti en entier revient en plus grand nombre et un peu plus cher, ce qui ne part pas en plus petit nombre et moins cher
    // une semaine presque sans client (serveur fermé, avant l'ouverture) n'apprend rien : sinon tous les stocks et les
    // prix seraient déjà au plancher le jour où les joueurs arrivent
    var clients = 0
    if (vieux) ENIY_ARTICLES.forEach(a => { clients += vieux.getInt(a[0]) })
    ENIY_ARTICLES.forEach(a => {
      var f = vieux && vieux.contains('f_' + a[0]) ? vieux.getDouble('f_' + a[0]) : 1
      var g = vieux && vieux.contains('g_' + a[0]) ? vieux.getDouble('g_' + a[0]) : 1
      if (vieux && vieux.getInt('semaine') == w - 1 && clients >= ENIY_APPRENTISSAGE_MIN) {
        var r = ECOR.eniySemaine(f, g, vieux.getInt(a[0]), Math.max(1, Math.round(a[7] * f)) + vieux.getInt('r_' + a[0]))
        f = r.f; g = r.g
      } else if (vieux) { f += (1 - f) * 0.2; g += (1 - g) * 0.2 }   // serveur fermé plus d'une semaine : retour vers la normale
      c.putDouble('f_' + a[0], f)
      c.putDouble('g_' + a[0], g)
    })
    // Revue du 16/12 : cette ligne avait disparu. Sans elle la nouvelle semaine n'était jamais enregistrée : les stocks ne
    // revenaient pas le lundi et la radio répétait « Arrivage du lundi » toutes les 5 minutes.
    pd.put('atheria_eniy', c)
    // 25/12 : sur la radio d'Eniy ; atheriaRadio est celle des primes, l'arrivage sortait sous le titre « Avis de recherche »
    if (avant) atheriaHudRadioTous(server, 'eniy', '« Nouvel arrivage ! Stocks refaits, prix revus. Les premiers servis sont les mieux servis. »', 'Eniy :')
  }
  return pd.getCompound('atheria_eniy')
}
function atheriaEniyVendu(a, server) { return atheriaEniyVentes(server).getInt(a[0]) }
function atheriaEniyStock(a, server) {
  var v = atheriaEniyVentes(server), f = v.contains('f_' + a[0]) ? v.getDouble('f_' + a[0]) : 1
  return Math.max(1, Math.round(a[7] * f)) + v.getInt('r_' + a[0])
}
function atheriaEniyReste(a, server) { return Math.max(0, atheriaEniyStock(a, server) - atheriaEniyVendu(a, server)) }

// réassort du jeudi à 18 h (heure de La Réunion) : ce qui est presque épuisé revient en partie, sauf les exclusifs
function atheriaEniyReassort(server) {
  var v = atheriaEniyVentes(server)
  if (v.getInt('jeudi')) return 0
  var pos = ((Date.now() + 4 * 3600 * 1000 + 3 * 86400 * 1000) % (7 * 86400 * 1000)) / 86400000
  if (pos < ECOR.eniy.reassort.jour) return 0
  var noms = []
  ENIY_ARTICLES.forEach(a => {
    if (a[9]) return
    var plus = ECOR.eniyReassort(v.getInt(a[0]), atheriaEniyStock(a, server))
    if (plus > 0) { v.putInt('r_' + a[0], plus); if (!a[10]) noms.push(a[1]) }
  })
  v.putInt('jeudi', 1)
  server.persistentData.put('atheria_eniy', v)
  if (noms.length) atheriaHudRadioTous(server, 'eniy', '« Réassort du jeudi ! ' + (noms.length <= 2 ? noms.join(' et ') : noms.length + ' articles') + ' de retour sur l\'étal. Y en aura pas pour tout le monde. »', 'Eniy :')
  return noms.length
}

// clé de marché d'un article (atheria_eco_marche.js) : tacz:ammo{tacz:9mm} pour les munitions
function atheriaEniyCle(a) {
  var m = String(a[2]).match(/(AmmoId|GunId|AttachmentId):"([^"]+)"/)
  return String(a[2]).split('[')[0] + (m ? '{' + m[2] + '}' : '')
}
// Ce qu'Eniy paie au comptoir (spores, trophées, cuir) : le prix écrit, toujours. Revue du 16/12 : ces prix suivaient le
// cours (45 %), donc deux joueurs pouvaient les faire monter en se vendant l'objet, et plusieurs lignes avaient perdu un bon.
function atheriaEniyRachatPrix(r, server) { return r[2] }

// achats du joueur cette semaine, par article
function atheriaEniyAchats(p) {
  var pd = p.persistentData, w = atheriaEniySemaine()
  if (!pd.contains('atheria_eniy_achats') || pd.getCompound('atheria_eniy_achats').getInt('semaine') != w) {
    var c = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))()
    c.putInt('semaine', w)
    pd.put('atheria_eniy_achats', c)
  }
  return pd.getCompound('atheria_eniy_achats')
}
function atheriaEniyResteJoueur(a, p) { return Math.max(0, a[8] - atheriaEniyAchats(p).getInt(a[0])) }

// Prix d'un article (règles : ECOR.eniyPrix). Le cours de l'objet, la marge d'Eniy, l'humeur de la semaine (±15 %), la
// rareté (jusqu'à +50 % quand le stock part), ce qu'il a appris de la demande, l'indice de la monnaie ; le tout dans un
// couloir de 0,6 à 2,2 fois le prix normal ; puis la promotion et le marchandage.
// auMieux : le prix le plus bas qu'un joueur peut obtenir en ce moment (pour la brocante et le plafond du tableau).
function atheriaEniyPrixServeur(a, server, auMieux, p) {
  var cle = atheriaEniyCle(a), v = atheriaEniyVentes(server)
  return ECOR.eniyPrix({
    ref: atheriaValeurRef(cle), cours: atheriaCours(server, cle), n: a[3],
    hasard: atheriaEniyHash(a[0] + atheriaEniySemaine()), vendu: v.getInt(a[0]), stock: atheriaEniyStock(a, server),
    demande: v.contains('g_' + a[0]) ? v.getDouble('g_' + a[0]) : 1, indice: atheriaIndiceMonnaie(server),
    promo: a[0] == atheriaEniyPromo(), marchandage: !!auMieux || !!(p && p.tags.contains('skill_debrouille_1')), secours: a[4]
  })
}
function atheriaEniyPrix(a, p) { return p ? atheriaEniyPrixServeur(a, p.server, false, p) : a[4] }

function atheriaEniyStade(p) {
  var sb = p.server.scoreboard, o = sb.getObjective('atheria_stade')
  if (!o) return 1
  var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
  return Math.max(1, sb.getOrCreatePlayerScore(SH.forNameOnly(p.username), o).get())
}

function atheriaEniyTarifs(p, rayon) {
  var stade = atheriaEniyStade(p), promo = atheriaEniyPromo()
  p.tell(Text.gold('— Eniy, ' + (rayon ? ENIY_RAYONS[rayon] : 'tarifs de la semaine') + ' —'))
  ENIY_ARTICLES.forEach(a => {
    if (a[10] || (rayon && a[6] != rayon)) return
    var reste = atheriaEniyReste(a, p.server), perso = atheriaEniyResteJoueur(a, p)
    var ligne = a[1] + ' : ' + atheriaEniyPrix(a, p) + ' bons' + (a[9] ? ' [exclusif]' : '') + (reste == 0 ? '  (épuisé jusqu\'à lundi)' : '  (stock ' + reste + (perso < a[8] ? ', encore ' + perso + ' pour toi' : '') + ')')
    if (a[5] > stade) p.tell(Text.darkGray(ligne + '  (s\'ouvre au stade ' + a[5] + ')'))
    else if (reste == 0 || perso == 0) p.tell(Text.darkGray(ligne + (perso == 0 ? '  (ta limite de la semaine)' : '')))
    else if (a[0] == promo) p.tell(Text.green(ligne + '  (promo de la semaine)'))
    else p.tell(Text.gray(ligne))
  })
  if (!rayon) {
    var r = ENIY_RACHAT.filter(x => x[0] == atheriaEniyRecherche())[0]
    p.tell(Text.yellow('Eniy recherche cette semaine : ' + r[1] + ' (' + (atheriaEniyRachatPrix(r, p.server) * 2) + ' bons les ' + r[3] + ').'))
  }
  return 1
}

// Message d'Eniy : dans la boutique à l'écran (mod atheria_hud) si elle est ouverte, sinon dans le chat
function atheriaEniyDire(p, ecran, texte, couleur) {
  if (ecran) { ecran.message = texte; ecran.ok = couleur == 'yellow'; return }
  p.tell(couleur == 'red' ? Text.red(texte) : couleur == 'yellow' ? Text.yellow(texte) : Text.gray(texte))
}

function atheriaEniyAcheter(p, cle, ecran, chez) {
  var a = ENIY_ARTICLES.filter(x => x[0] == cle)[0]
  // un joueur devant Eniy ne commande pas chez le ferrailleur en tapant la commande
  if (!a || (a[10] || '') != (chez || '')) return 0
  if (chez) return atheriaMarchandAcheter(p, a, ecran, chez)
  if (a[5] > atheriaEniyStade(p)) { atheriaEniyDire(p, ecran, 'Eniy : « Ça, c\'est pour ceux qui ont tenu un peu plus longtemps que toi. Reviens plus tard. » (S\'ouvre au stade ' + a[5] + '.)', 'gray'); return 0 }
  if (atheriaEniyReste(a, p.server) <= 0) { atheriaEniyDire(p, ecran, 'Eniy : « Rupture de stock. Ça revient lundi. »', 'red'); return 0 }
  if (atheriaEniyResteJoueur(a, p) <= 0) { atheriaEniyDire(p, ecran, 'Eniy : « ' + a[8] + ' par client et par semaine pour ' + a[1].toLowerCase() + '. Pas de revendeurs. À part moi. »', 'red'); return 0 }
  var prix = atheriaEniyPrix(a, p)
  var dispo = atheriaCompter(p, 'atheria:bon_caf')
  if (dispo < prix) { atheriaEniyDire(p, ecran, a[1] + ' : ' + prix + ' bons. Il t\'en manque ' + (prix - dispo) + '. Eniy ne fait pas crédit.', 'red'); return 0 }
  if (atheriaRetirer(p, 'atheria:bon_caf', prix) !== prix) { atheriaEniyDire(p, ecran, 'Paiement refusé.', 'red'); return 0 }
  atheriaEniyRemettre(p, a, prix, 'eniy_achat_')
  var reste = atheriaEniyReste(a, p.server)
  atheriaEniyDire(p, ecran, 'Eniy encaisse ' + prix + ' bons pour : ' + a[1] + '. ' + (reste == 0 ? '« C\'était le dernier. Le prix du rêve. »' : reste <= 2 ? '« Il n\'en reste que ' + reste + '. Ça va partir. »' : '« Satisfait ou satisfait. »'), 'yellow')
  return 1
}

// l'achat est payé : l'article, le registre, le stock du serveur et la limite du joueur
function atheriaEniyRemettre(p, a, prix, source) {
  p.server.runCommandSilent('give ' + p.username + ' ' + a[2] + ' ' + a[3])
  if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, source + a[0], -prix)
  var v = atheriaEniyVentes(p.server); v.putInt(a[0], v.getInt(a[0]) + 1); p.server.persistentData.put('atheria_eniy', v)
  var ach = atheriaEniyAchats(p); ach.putInt(a[0], ach.getInt(a[0]) + 1); p.persistentData.put('atheria_eniy_achats', ach)
}

// ce qu'un marchand rachète, et ce que vaut un lot cette semaine (chez : '' = Eniy)
function atheriaEniyListe(chez) { return chez ? MARCHANDS[chez].rachat : ENIY_RACHAT }
function atheriaEniyDouble(r, chez) {
  if (!chez) return r[0] == atheriaEniyRecherche()
  var d = atheriaMarchandPrime()
  return d.chez == chez && d.ligne[0] == r[0]
}
function atheriaEniyGain(p, r, lots, chez) {
  return Math.round(lots * atheriaEniyRachatPrix(r, p.server) * (atheriaEniyDouble(r, chez) ? 2 : 1) * (!chez && atheriaSemaine() == 'marche' ? 1.5 : 1))
}

// ligne : identifiant d'une seule ligne à vendre ; sans elle, « Tout vendre » (tout sauf ce qui sert à fabriquer)
function atheriaEniyVendre(p, ecran, ligne, chez) {
  var nom = chez ? MARCHANDS[chez].nom : 'Eniy', total = 0, lignes = []
  var liste = atheriaEniyListe(chez).filter(r => ligne ? r[0] == ligne : !r[5])
  // 25/12 : le bouton « Tout vendre » annonce le plein tarif, mais au-delà de 120 bons revendus dans la semaine Eniy paie
  // 50 % puis 25 % : le joueur l'apprenait une fois la marchandise partie. Quand la paie sera réduite, Eniy le dit
  // d'abord, rien n'est pris, et un 2e clic dans les 30 s vend (comme la brocante, corrigée le 16/12).
  var brut = 0
  liste.forEach(r => {
    var lots = Math.floor(atheriaEniyCompterRachat(p, r) / r[3])
    if (lots > 0) brut += atheriaEniyGain(p, r, lots, chez)
  })
  if (brut > 0 && typeof atheriaEcoRachatApercu === 'function') {
    // l'avis vaut pour cette vente-là : cliquer une autre ligne redemande
    var apercu = atheriaEcoRachatApercu(p, brut, chez), pd = p.persistentData, quoi = (chez || '') + '|' + (ligne || '')
    if (apercu.reduit && !(Date.now() - pd.getLong('atheria_eniy_vente_avis') < 30000 && String(pd.getString('atheria_eniy_vente_quoi')) == quoi)) {
      pd.putLong('atheria_eniy_vente_avis', Date.now())
      pd.putString('atheria_eniy_vente_quoi', quoi)
      atheriaEniyDire(p, ecran, (chez ? 'Au-delà de ' + atheriaEcoPaliers(chez)[0][0] + ' bons par semaine, ' + nom + ' paie moins : ' + apercu.paye + ' bons, pas ' + brut + '.'
        : 'Eniy : « Je croule sous ta marchandise cette semaine : ' + apercu.paye + ' bons pour le tout, pas ' + brut + '. »') + ' Reclique pour vendre quand même.', 'red')
      return 0
    }
    pd.remove('atheria_eniy_vente_avis')
  }
  liste.forEach(r => {
    var lots = Math.floor(atheriaEniyCompterRachat(p, r) / r[3])
    if (lots <= 0) return
    var retire = atheriaEniyRetirerRachat(p, r, lots * r[3])
    lots = Math.floor(retire / r[3])
    var gain = atheriaEniyGain(p, r, lots, chez)
    total += gain
    lignes.push(lots * r[3] + ' ' + r[1] + ' : ' + gain + ' bons')
  })
  if (total == 0) {
    atheriaEniyDire(p, ecran, ligne ? 'Il t\'en faut plus pour faire un lot.' : chez ? 'Tu n\'as rien que ' + nom + ' achète.'
      : 'Eniy : « T\'as rien qui m\'intéresse. Des spores, des fragments, de la chair, et tout ce qui vient des Zamani : c\'est ça qui se vend. »', 'gray')
    return 0
  }
  // rachat dégressif par semaine (atheria_economie.js) : au-delà de 120 bons de rachat, Eniy paie moins (60 chez les autres)
  var r = typeof atheriaEcoRachat === 'function' ? atheriaEcoRachat(p, total, chez) : { paye: total, reduit: false }
  total = r.paye
  if (total > 0) p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + total)
  if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, chez ? 'rachat_' + chez : 'eniy_rachat', total)
  if (!chez && typeof atheriaAoAvancer === 'function') atheriaAoAvancer(p, 'eniy', total)
  if (!ecran) lignes.forEach(l => p.tell(Text.gray(l)))
  atheriaEniyDire(p, ecran, nom + ' te tend ' + total + ' bon' + (total > 1 ? 's' : '') + '. ' + (chez ? (r.reduit ? 'Paie réduite jusqu\'à lundi.' : '')
    : r.reduit ? '« Je croule sous ta marchandise cette semaine. Je paie moins jusqu\'à lundi. »' : '« Le marché te remercie. »'), 'yellow')
  return 1
}

// ---------------------------------------------------------------- boutique à l'écran (mod atheria_hud, Mika 24/11)
// Le dialogue d'Eniy ouvre la boutique : /atheria_eniy <joueur> boutique [acheter|vendre].
// Les boutons de l'écran envoient /eniy acheter <article> ou /eniy vendre, acceptés seulement près d'Eniy, peu après l'ouverture.
var ENIY_ECRAN = { duree: 10 * 60 * 1000, rayon: 16 }

function atheriaEniyEcran(p, onglet, ecran) {
  var stade = atheriaEniyStade(p), promo = atheriaEniyPromo(), chez = atheriaEniyChez(p), m = chez ? MARCHANDS[chez] : null
  var rayons = m ? m.rayons : ENIY_RAYONS
  var d = {
    onglet: onglet || 'acheter',
    solde: atheriaCompter(p, 'atheria:bon_caf'),
    marche: !m && atheriaSemaine() == 'marche',
    // HUD 1.1.39 : un autre marchand qu'Eniy (nom, devise, couleur, sa caisse du tableau), et ce qui reste au plein tarif
    marchand: m ? atheriaMarchandFiche(p, chez) : null,
    quota: [atheriaEcoRachatDeja(p, chez), atheriaEcoPaliers(chez)[0][0]],
    rayons: Object.keys(rayons).map(k => [k, rayons[k]]),
    // [clé, nom, objet, nombre, prix, bloqué par le stade, rayon, promo, stock restant, reste pour le joueur, exclusif]
    // ... puis [11] tendance du cours (-1, 0, 1), [12] stock de la semaine, [13] stade qui ouvre l'article
    articles: ENIY_ARTICLES.filter(a => (a[10] || '') == chez).map(a => [a[0], a[1], a[2], a[3], atheriaEniyPrix(a, p), a[5] > stade, a[6], a[0] == promo, atheriaEniyReste(a, p.server), atheriaEniyResteJoueur(a, p), !!a[9],
      typeof atheriaCoursTendance == 'function' ? atheriaCoursTendance(p.server, atheriaEniyCle(a)) : 0, atheriaEniyStock(a, p.server), a[5]]),
    stade: stade,
    // ce que le joueur possède d'abord, puis ce qui est payé double ; [6] utile : hors de « Tout vendre »
    rachat: atheriaEniyListe(chez).map(r => { var x2 = atheriaEniyDouble(r, chez); return [r[0], r[1], atheriaEniyRachatPrix(r, p.server) * (x2 ? 2 : 1), r[3], atheriaEniyCompterRachat(p, r), x2, !!r[5]] })
      .sort((x, y) => (y[4] > 0) - (x[4] > 0) || y[5] - x[5]),
    // brocante (atheria_eco_marche.js) : lots d'occasion [id, objet SNBT, nom, nombre, prix, tendance], et l'offre d'Eniy
    // pour ce que le joueur tient [objet SNBT, nom, nombre, prix proposé (0 = refusé), raison du refus]
    brocante: !m && typeof atheriaBrocanteListe == 'function' ? atheriaBrocanteListe(p.server) : [],
    main: (function () {
      var st = p.mainHandItem
      if (m || st.isEmpty() || typeof atheriaBrocanteOffre != 'function') return null
      var o = atheriaBrocanteOffre(p, st)
      return [String(st.save(p.server.registryAccess()).toString()), typeof atheriaEchNom == 'function' ? atheriaEchNom(st) : String(st.id), st.getCount(), o.prix, o.raison || '']
    })(),
    message: ecran ? ecran.message || '' : '',
    ok: ecran ? !!ecran.ok : false
  }
  atheriaHud(p, { t: 'ecran', genre: 'boutique', json: JSON.stringify(d) })
  return 1
}

// chez qui le joueur a ouvert la boutique ('' = Eniy)
function atheriaEniyChez(p) {
  var c = String(p.persistentData.getString('atheria_eniy_chez'))
  return typeof MARCHANDS != 'undefined' && MARCHANDS[c] ? c : ''
}

function atheriaEniyOuvrir(p, onglet, chez) {
  if (typeof atheriaHud !== 'function') return atheriaEniyTarifs(p, null)
  var pd = p.persistentData
  pd.putString('atheria_eniy_chez', chez || '')
  pd.putLong('atheria_eniy_ecran', Date.now())
  pd.putDouble('atheria_eniy_x', p.x)
  pd.putDouble('atheria_eniy_z', p.z)
  return atheriaEniyEcran(p, onglet, null)
}

function atheriaEniyPres(p) {
  var pd = p.persistentData, t = pd.getLong('atheria_eniy_ecran')
  if (!t || Date.now() - t > ENIY_ECRAN.duree) return false
  var dx = p.x - pd.getDouble('atheria_eniy_x'), dz = p.z - pd.getDouble('atheria_eniy_z')
  return dx * dx + dz * dz <= ENIY_ECRAN.rayon * ENIY_ECRAN.rayon
}

function atheriaEniyBouton(p, action, cle) {
  var chez = atheriaEniyChez(p)
  if (!atheriaEniyPres(p)) {
    atheriaHud(p, { t: 'ecran', genre: 'fermer' })
    p.tell(Text.gray(chez ? 'Retourne voir ' + MARCHANDS[chez].nom + ' pour faire affaire.' : 'Eniy est parti. Retourne le voir pour faire affaire.'))
    return 0
  }
  // 25/12 : chaque action acceptée relance les 10 minutes (elles ne partaient que de l'ouverture : « Eniy est parti » face à lui)
  p.persistentData.putLong('atheria_eniy_ecran', Date.now())
  var ecran = {}
  if (chez && action.indexOf('brocante') == 0) return 0
  var r = action == 'vendre' ? atheriaEniyVendre(p, ecran, cle, chez) : action == 'caisse' ? atheriaMarchandCaisse(p, ecran, chez) : action == 'brocante_vendre' ? atheriaBrocanteVendre(p, ecran)
    : action == 'brocante_acheter' ? atheriaBrocanteAcheter(p, parseInt(cle), ecran) : atheriaEniyAcheter(p, cle, ecran, chez)
  // l'inventaire change au tick suivant (give) : la boutique se met à jour juste après
  p.server.scheduleInTicks(2, () => atheriaEniyEcran(p, action.indexOf('brocante') == 0 ? 'brocante' : action == 'caisse' ? 'vendre' : action, ecran))
  return r
}

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  event.register(Commands.literal('atheria_eniy').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .then(Commands.literal('tarifs').executes(ctx => atheriaEniyTarifs(Arg.PLAYER.getResult(ctx, 'joueur'), null))
        .then(Commands.argument('rayon', Arg.STRING.create(event)).executes(ctx => atheriaEniyTarifs(Arg.PLAYER.getResult(ctx, 'joueur'), String(Arg.STRING.getResult(ctx, 'rayon'))))))
      .then(Commands.literal('acheter').then(Commands.argument('article', Arg.STRING.create(event))
        .executes(ctx => atheriaEniyAcheter(Arg.PLAYER.getResult(ctx, 'joueur'), String(Arg.STRING.getResult(ctx, 'article'))))))
      .then(Commands.literal('vendre').executes(ctx => atheriaEniyVendre(Arg.PLAYER.getResult(ctx, 'joueur'))))
      .then(Commands.literal('boutique').executes(ctx => atheriaEniyOuvrir(Arg.PLAYER.getResult(ctx, 'joueur'), 'acheter'))
        .then(Commands.argument('onglet', Arg.STRING.create(event)).executes(ctx => atheriaEniyOuvrir(Arg.PLAYER.getResult(ctx, 'joueur'), String(Arg.STRING.getResult(ctx, 'onglet'))))
          // dialogue d'un autre marchand : /atheria_eniy <joueur> boutique vendre ferrailleur
          .then(Commands.argument('marchand', Arg.STRING.create(event)).executes(ctx => atheriaEniyOuvrir(Arg.PLAYER.getResult(ctx, 'joueur'), String(Arg.STRING.getResult(ctx, 'onglet')), String(Arg.STRING.getResult(ctx, 'marchand')))))))))
  // boutons de la boutique à l'écran (sans droits d'opérateur, mais seulement près d'Eniy)
  event.register(Commands.literal('eniy')
    .then(Commands.literal('acheter').then(Commands.argument('article', Arg.STRING.create(event))
      .executes(ctx => ctx.source.player ? atheriaEniyBouton(ctx.source.player, 'acheter', String(Arg.STRING.getResult(ctx, 'article'))) : 0)))
    .then(Commands.literal('vendre').executes(ctx => ctx.source.player ? atheriaEniyBouton(ctx.source.player, 'vendre', null) : 0)
      .then(Commands.argument('ligne', Arg.GREEDY_STRING.create(event))
        .executes(ctx => ctx.source.player ? atheriaEniyBouton(ctx.source.player, 'vendre', String(Arg.GREEDY_STRING.getResult(ctx, 'ligne'))) : 0)))
    // chez un autre marchand : reprendre sa caisse du tableau
    .then(Commands.literal('caisse').executes(ctx => ctx.source.player ? atheriaEniyBouton(ctx.source.player, 'caisse', null) : 0))
    // brocante : vendre ce qu'on tient, acheter un lot d'occasion
    .then(Commands.literal('brocante_vendre').executes(ctx => ctx.source.player ? atheriaEniyBouton(ctx.source.player, 'brocante_vendre', null) : 0))
    .then(Commands.literal('brocante_acheter').then(Commands.argument('lot', Arg.INTEGER.create(event))
      .executes(ctx => ctx.source.player ? atheriaEniyBouton(ctx.source.player, 'brocante_acheter', String(Arg.INTEGER.getResult(ctx, 'lot'))) : 0))))
})

// arrivage du lundi annoncé même si personne n'achète (vérifié toutes les 5 minutes)
ServerEvents.tick(event => {
  if (event.server.tickCount % 6000 != 1500) return
  ENIY_SERVEUR.srv = event.server
  atheriaEniyVentes(event.server)
  atheriaEniyReassort(event.server)
})

// exclusifs « Ali Baba » : nulle part ailleurs que chez Eniy (ni coffres, ni recettes)
var ENIY_EXCLUSIFS = ENIY_ARTICLES.filter(a => a[9]).map(a => a[2])
ServerEvents.recipes(event => { ENIY_EXCLUSIFS.forEach(id => event.remove({ output: id })) })
LootJS.modifiers(event => {
  ENIY_EXCLUSIFS.forEach(id => {
    event.addTableModifier(LootType.CHEST).removeLoot(id)
    event.addTableModifier(LootType.ENTITY).removeLoot(id)
  })
})
