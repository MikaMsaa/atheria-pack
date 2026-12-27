// priority: -1
// Atheria - les marchands de l'île (Mika 27/12 : « éparpiller plusieurs marchands comme Eniy pour la revente d'item », puis
// « Tout construire, dans l'ordre du plan »). Eniy garde les prises de combat ; chacun de ceux-ci achète une famille de choses
// qui encombrent les sacs et vend le matériel de son métier. Ils se servent du moteur d'Eniy (atheria_eniy.js) : mêmes stocks
// de la semaine, mêmes limites, même écran ; leurs articles sont ajoutés à ENIY_ARTICLES avec leur clé en 11e colonne.
//  - aucun n'achète ni ne vend d'or, de diamant, de netherite ou de pièces de voiture : ces matières ne s'achètent pas ;
//  - ce qu'ils achètent est payé à prix fixe, environ 40 % de la valeur, et de moins en moins au-delà de 60 bons par semaine
//    et par marchand (ECO.rachatPaliersMarchand) ;
//  - chaque semaine, une marchandise d'un seul marchand est payée double, annoncée à la radio ;
//  - pour 2 bons, chacun rend la caisse du tableau de Longoni, sans faire la route.
// Chargé après atheria_eniy.js (priorité -1). Les personnages sont posés par atheria_pnj_quete.js, leurs dialogues ouvrent
// /atheria_eniy <joueur> boutique acheter|vendre <clé du marchand>.
var MARCHANDS_CAISSE = 2   // bons pour rendre la caisse du tableau

// rachat : mêmes colonnes que ENIY_RACHAT ; « true » en dernier = hors de « Tout vendre » (le joueur peut en avoir besoin)
var MARCHANDS = {
  ferrailleur: {
    nom: 'Madi Souf', metier: 'Ferrailleur de Kawéni', ou: 'à Kawéni', couleur: '#B5733C',
    devise: 'Le métal, je le pèse. Le reste, tu le gardes.',
    rayons: { mine: 'Mine', chantier: 'Chantier' },
    rachat: [
      ['minecraft:raw_iron', 'fer brut ou en lingots', 1, 4, /^minecraft:(raw_iron|iron_ingot)$/, true],
      ['minecraft:raw_copper', 'cuivre brut ou en lingots', 1, 4, /^minecraft:(raw_copper|copper_ingot)$/, true],
      ['create:raw_zinc', 'zinc brut ou en lingots', 1, 4, /^create:(raw_zinc|zinc_ingot)$/, true],
      ['minecraft:lapis_lazuli', 'lapis', 1, 5, null, true],
      ['minecraft:redstone', 'redstone', 1, 6, null, true],
      ['minecraft:coal', 'charbon', 1, 10, null, true],
      ['minecraft:quartz', 'quartz', 1, 16, null, true]
    ],
    vente: [
      ['fer_pioche', 'Pioche en fer', 'minecraft:iron_pickaxe', 1, 3, 1, 'mine', 20, 2],
      ['fer_pelle', 'Pelle en fer', 'minecraft:iron_shovel', 1, 2, 1, 'mine', 15, 1],
      ['fer_torches', 'Torches (x32)', 'minecraft:torch', 32, 3, 1, 'mine', 40, 5],
      ['fer_lanternes', 'Lanternes (x4)', 'minecraft:lantern', 4, 5, 1, 'mine', 20, 3],
      ['fer_piles', 'Piles de lampe (x4)', 'flashlight:battery', 4, 5, 1, 'mine', 20, 3],
      ['fer_seau', 'Seau', 'minecraft:bucket', 1, 2, 1, 'mine', 12, 2],
      ['fer_echelles', 'Échelles (x16)', 'minecraft:ladder', 16, 2, 1, 'chantier', 25, 4],
      ['fer_echafaudages', 'Échafaudages (x16)', 'minecraft:scaffolding', 16, 2, 1, 'chantier', 25, 4],
      ['fer_rails', 'Rails (x16)', 'minecraft:rail', 16, 6, 1, 'chantier', 20, 4],
      ['fer_propulseurs', 'Rails de propulsion (x4)', 'minecraft:powered_rail', 4, 7, 1, 'chantier', 10, 2],
      ['fer_wagonnet', 'Wagonnet', 'minecraft:minecart', 1, 5, 1, 'chantier', 8, 2],
      ['fer_andesite', 'Alliage d\'andésite (x8)', 'create:andesite_alloy', 8, 2, 1, 'chantier', 20, 3]
    ]
  },
  maraichere: {
    nom: 'Mama Zoulfata', metier: 'Maraîchère de Coconi', ou: 'à Coconi', couleur: '#7FA650',
    devise: 'La terre donne encore. Il faut juste s\'en occuper.',
    rayons: { graines: 'Graines et plants', elevage: 'Élevage' },
    rachat: [
      ['minecraft:wheat', 'légumes et blé', 1, 64, /^(minecraft:(wheat|carrot|potato|beetroot|pumpkin)|farmersdelight:(tomato|onion|cabbage|rice))$/, true],
      ['minecraft:beef', 'viandes de ferme et gibier', 1, 16, /^(minecraft:(cooked_)?(beef|porkchop|mutton|chicken|rabbit)|naturalist:(cooked_)?(venison|bushmeat|duck|drumstick|mammoth_meat))$/, true],
      ['farmersdelight:beef_stew', 'plats cuisinés', 1, 8, /^(minecraft:(rabbit_stew|mushroom_stew|beetroot_soup|pumpkin_pie)|farmersdelight:(baked_cod_stew|beef_stew|chicken_soup|vegetable_soup|fish_stew|fried_rice|pumpkin_soup|onion_soup|noodle_soup|bone_broth|mixed_salad|fruit_salad|egg_sandwich|chicken_sandwich|bacon_sandwich|hamburger|mutton_wrap|dumplings|stuffed_potato|cabbage_rolls|bacon_and_eggs|ratatouille|steak_and_potatoes|pasta_with_meatballs|pasta_with_mutton_chop|mushroom_rice|roasted_mutton_chops|vegetable_noodles|squid_ink_pasta|grilled_salmon|roast_chicken|stuffed_pumpkin|honey_glazed_ham|shepherds_pie))$/, true]
    ],
    vente: [
      ['mar_chou', 'Graines de chou (x4)', 'farmersdelight:cabbage_seeds', 4, 1, 1, 'graines', 20, 2],
      ['mar_riz', 'Riz à planter (x8)', 'farmersdelight:rice', 8, 1, 1, 'graines', 20, 2],
      ['mar_oignon', 'Oignons à planter (x8)', 'farmersdelight:onion', 8, 1, 1, 'graines', 20, 2],
      ['mar_pasteque', 'Graines de pastèque (x4)', 'minecraft:melon_seeds', 4, 1, 1, 'graines', 20, 2],
      ['mar_citrouille', 'Graines de citrouille (x4)', 'minecraft:pumpkin_seeds', 4, 1, 1, 'graines', 20, 2],
      ['mar_cerisier', 'Pousses de cerisier (x4)', 'minecraft:cherry_sapling', 4, 1, 1, 'graines', 15, 2],
      ['mar_palmier', 'Pousses de palmier (x4)', 'biomesoplenty:palm_sapling', 4, 1, 1, 'graines', 15, 2],
      ['mar_engrais', 'Poudre d\'os (x32)', 'minecraft:bone_meal', 32, 2, 1, 'graines', 20, 3],
      ['mar_terreau', 'Terre riche (x4)', 'farmersdelight:rich_soil', 4, 5, 1, 'graines', 15, 2],
      ['mar_poules', 'Poules (x2)', 'minecraft:chicken_spawn_egg', 2, 8, 1, 'elevage', 8, 1],
      ['mar_moutons', 'Moutons (x2)', 'minecraft:sheep_spawn_egg', 2, 14, 1, 'elevage', 6, 1],
      ['mar_cochons', 'Cochons (x2)', 'minecraft:pig_spawn_egg', 2, 14, 1, 'elevage', 6, 1],
      ['mar_vaches', 'Vaches (x2)', 'minecraft:cow_spawn_egg', 2, 18, 1, 'elevage', 6, 1],
      ['mar_ruche', 'Ruche', 'minecraft:beehive', 1, 1, 1, 'elevage', 10, 2],
      ['mar_laisse', 'Laisses (x2)', 'minecraft:lead', 2, 1, 1, 'elevage', 20, 2]
    ]
  },
  brocanteur: {
    nom: 'Bwana Soufou', metier: 'Brocanteur de Mamoudzou', ou: 'au marché de Mamoudzou', couleur: '#8E6BA8',
    devise: 'Chaque objet a eu un propriétaire. Je leur en cherche un autre.',
    rayons: { mobilier: 'Mobilier', deco: 'Décoration' },
    rachat: [
      ['minecraft:music_disc_cat', 'disques', 1, 2, /:music_disc_/],
      ['minecraft:angler_pottery_sherd', 'tessons de poterie', 2, 1, /_pottery_sherd$/],
      ['jurassicreborn:action_figure/action_figure_tyrannosaurus', 'figurines et porte-clés du parc', 2, 1, /^jurassicreborn:(action_figure\/|(amber|mr_dna)_keychain$)/],
      ['bunkers:military_document', 'documents militaires', 1, 1],
      ['crittersandcompanions:pearl_necklace_1', 'colliers de perles', 2, 1, /^crittersandcompanions:pearl_necklace_/],
      ['bunkers:electronic_component', 'composants électroniques', 1, 3, null, true],
      ['minecraft:nautilus_shell', 'coquilles de nautile', 1, 3],
      ['minecraft:painting', 'tableaux', 1, 6],
      ['minecraft:saddle', 'selles', 1, 6, null, true],
      ['minecraft:amethyst_shard', 'éclats d\'améthyste', 1, 8, null, true]
    ],
    vente: [
      ['bro_canape', 'Canapé en chêne', 'handcrafted:oak_couch', 1, 2, 1, 'mobilier', 15, 3],
      ['bro_lit', 'Lit à baldaquin en chêne', 'handcrafted:oak_fancy_bed', 1, 2, 1, 'mobilier', 10, 1],
      ['bro_bureau', 'Bureau en chêne', 'handcrafted:oak_desk', 1, 2, 1, 'mobilier', 12, 2],
      ['bro_etageres', 'Bibliothèques (x4)', 'minecraft:bookshelf', 4, 8, 1, 'mobilier', 12, 3],
      ['bro_mannequin', 'Porte-armure', 'minecraft:armor_stand', 1, 2, 1, 'mobilier', 15, 3],
      ['bro_jukebox', 'Jukebox', 'minecraft:jukebox', 1, 8, 1, 'mobilier', 5, 1],
      ['bro_globe', 'Globe terrestre', 'supplementaries:globe', 1, 12, 1, 'deco', 5, 1],
      ['bro_horloge', 'Horloge de parquet', 'supplementaries:clock_block', 1, 8, 1, 'deco', 5, 1],
      ['bro_lustre', 'Lustre en fer', 'mcwlights:iron_chandelier', 1, 6, 1, 'deco', 8, 2],
      ['bro_lampes', 'Lampes en papier (x2)', 'mcwlights:white_paper_lamp', 2, 3, 1, 'deco', 12, 2],
      ['bro_toile', 'Grand tableau', 'handcrafted:fancy_painting', 1, 2, 1, 'deco', 12, 2],
      ['bro_cadres', 'Cadres (x4)', 'minecraft:item_frame', 4, 3, 1, 'deco', 15, 3],
      ['bro_vase', 'Vase émaillé blanc', 'handcrafted:white_glazed_wide_pot', 1, 1, 1, 'deco', 12, 3]
    ]
  },
  ichame: {
    nom: 'Ichame', metier: 'Pêcheur du Sud', ou: 'au village des Pêcheurs du Sud', couleur: '#4C8FA8',
    devise: 'La mer, elle donne rien. Elle prête.',
    rayons: { mer: 'En mer', voyage: 'Vivres' },
    rachat: [
      ['minecraft:cod', 'poissons frais', 1, 16, /^(minecraft:(cod|salmon|tropical_fish|pufferfish)|naturalist:(bass|catfish|anglerfish|blobfish|piranha)|crittersandcompanions:koi_fish)$/],
      ['minecraft:cooked_cod', 'poissons cuits', 1, 16, /^(minecraft:cooked_(cod|salmon)|naturalist:cooked_(bass|catfish|anglerfish|blobfish|piranha))$/, true],
      ['naturalist:crab_meat', 'crabes et coquillages', 1, 16, /^naturalist:(cooked_)?(crab|clam)_meat$/, true]
    ],
    vente: [
      ['ich_canne', 'Canne à pêche', 'minecraft:fishing_rod', 1, 2, 1, 'mer', 20, 2],
      ['ich_barque', 'Barque', 'minecraft:oak_boat', 1, 2, 1, 'mer', 15, 2],
      ['ich_barque_coffre', 'Barque avec coffre', 'minecraft:oak_chest_boat', 1, 3, 1, 'mer', 10, 1],
      ['ich_longue_vue', 'Longue-vue', 'minecraft:spyglass', 1, 3, 1, 'mer', 8, 1],
      ['ich_boussole', 'Boussole', 'minecraft:compass', 1, 5, 1, 'mer', 8, 1],
      ['ich_saumon', 'Saumon fumé (x16)', 'minecraft:cooked_salmon', 16, 5, 1, 'voyage', 25, 4],
      ['ich_mre', 'Rations de combat (x4)', 'militaristic_armor:mre', 4, 2, 1, 'voyage', 25, 4],
      ['ich_algues', 'Algues séchées (x32)', 'minecraft:dried_kelp', 32, 3, 1, 'voyage', 20, 3]
    ]
  }
}
Object.keys(MARCHANDS).forEach(k => MARCHANDS[k].vente.forEach(a => ENIY_ARTICLES.push(a.concat([false, k]))))

// le joueur a-t-il passé la porte de Rayek ? Avant, aucun de ces marchands ne lui est accessible.
function atheriaMarchandOuvert(p) {
  return p.tags.contains('q_ch1_checkpoint') || (typeof atheriaProgAncien == 'function' && atheriaProgAncien(p))
}

// la marchandise payée double cette semaine : { chez, ligne }
function atheriaMarchandPrime() {
  var w = atheriaEniySemaine(), cles = Object.keys(MARCHANDS), chez = cles[Math.floor(atheriaEniyHash('marchand' + w) * cles.length)], l = MARCHANDS[chez].rachat
  return { chez: chez, ligne: l[Math.floor(atheriaEniyHash('marchandise' + w) * l.length)] }
}

// le marchand qui achète cet objet, ou null (la brocante d'Eniy envoie vers lui)
function atheriaMarchandPour(id) {
  var k = Object.keys(MARCHANDS).filter(k => MARCHANDS[k].rachat.some(r => r[4] ? r[4].test(id) : r[0] == id))[0]
  return k ? MARCHANDS[k] : null
}

function atheriaMarchandFiche(p, chez) {
  var m = MARCHANDS[chez], c = atheriaEchCaisse(p)
  return { cle: chez, nom: m.nom, metier: m.metier, devise: m.devise, couleur: m.couleur, caisse: c.bons, colis: c.lots, frais: MARCHANDS_CAISSE }
}

function atheriaMarchandAcheter(p, a, ecran, chez) {
  var m = MARCHANDS[chez], non = t => { atheriaEniyDire(p, ecran, t, 'red'); return 0 }
  if (atheriaEniyReste(a, p.server) <= 0) return non('Plus rien en stock. Le prochain arrivage est lundi.')
  if (atheriaEniyResteJoueur(a, p) <= 0) return non('Tu as déjà pris ta part cette semaine. Reviens lundi.')
  var prix = atheriaEniyPrix(a, p), dispo = atheriaCompter(p, 'atheria:bon_caf')
  if (dispo < prix) return non(a[1] + ' : ' + prix + ' bons. Il t\'en manque ' + (prix - dispo) + '.')
  if (atheriaRetirer(p, 'atheria:bon_caf', prix) !== prix) return non('Paiement refusé.')
  atheriaEniyRemettre(p, a, prix, 'marchand_achat_')
  var reste = atheriaEniyReste(a, p.server)
  atheriaEniyDire(p, ecran, a[1] + ' : payé ' + prix + ' bon' + (prix > 1 ? 's' : '') + '.' + (reste == 0 ? ' C\'était le dernier.' : reste <= 2 ? ' Il en reste ' + reste + '.' : ''), 'yellow')
  return 1
}

function atheriaMarchandCaisse(p, ecran, chez) {
  if (!chez) return 0   // la caisse d'Eniy, c'est le tableau à côté de lui
  var r = atheriaEchVider(p, MARCHANDS_CAISSE)
  atheriaEniyDire(p, ecran, r.texte, r.ok ? 'yellow' : 'red')
  return r.ok ? 1 : 0
}

// la marchandise de la semaine, une fois par joueur et par semaine
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 1200 != 700) return
  var w = atheriaEniySemaine(), d = null
  server.players.forEach(p => {
    if (p.persistentData.getInt('atheria_marchand_sem') == w || !atheriaMarchandOuvert(p)) return
    d = d || atheriaMarchandPrime()
    p.persistentData.putInt('atheria_marchand_sem', w)
    atheriaHud(p, { t: 'radio', src: 'semaine', texte: MARCHANDS[d.chez].nom + ', ' + MARCHANDS[d.chez].ou + ', paie double pour : ' + d.ligne[1] + '. Jusqu\'à dimanche soir.', accent: 'Les marchands.' })
  })
})

// Un œuf d'animal posé sur un générateur de monstres le change en ferme à viande automatique : réservé aux opérateurs.
BlockEvents.rightClicked(event => {
  if (event.player && !event.player.isCreative() && /(^|_|:)spawner$/.test(String(event.block.id)) && /spawn_egg$/.test(String(event.item.id))) event.cancel()
})
