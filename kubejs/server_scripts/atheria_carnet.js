// Atheria - carnet du survivant (Mika 22/11, idée validée) : découvrir le pack en jouant, sans lire de guide.
//  - la première fois qu'un joueur obtient un objet clé d'un mod, une phrase lui dit à quoi il sert ;
//  - la première fois qu'il abat un infecté d'une famille, le carnet note la famille et sa faiblesse ;
//  - /carnet montre ce qui est découvert (objets et familles), avec ce qui reste à trouver.
var CARNET_OBJETS = [
  // [motif d'identifiant, nom, conseil, illustration du carnet (objet, avec ses données TaCZ au besoin)]
  [/^tacz:modern_kinetic_gun$/, 'Arme à feu', 'R pour recharger. Sans silencieux, chaque tir s\'entend de loin, et les infectés viennent au bruit.', 'tacz:modern_kinetic_gun|{GunId:"tacz:glock_17"}'],
  [/^tacz:ammo$/, 'Munitions', 'Y en a pas beaucoup. Tu peux aussi en fabriquer à l\'établi d\'armurier (TaCZ) avec de la poudre et du métal.', 'tacz:ammo|{AmmoId:"tacz:9mm"}'],
  [/^tacz:gun_smith_table$/, 'Établi d\'armurier', 'Pour fabriquer armes, munitions et accessoires (silencieux, viseurs). Pose-le dans ta base.', 'tacz:gun_smith_table'],
  [/^tacz:attachment$/, 'Accessoire d\'arme', 'Ça se monte sur une arme depuis l\'inventaire. Avec un silencieux, t\'attires pas la horde.'],
  [/gas_mask$/, 'Masque à gaz', 'Avec un filtre, il te protège dans la zone contaminée et pendant les tempêtes de cendres.', 'spore:gas_mask'],
  [/^atheria:filtre$/, 'Filtre', 'Il se visse tout seul sur ton masque quand l\'air devient toxique. Il s\'use, pense à en garder.', 'atheria:filtre'],
  [/^atheria:bidon_essence$/, 'Bidon d\'essence', 'Pour remplir le réservoir d\'un véhicule. Un bidon vide, tu le remplis en siphonnant une épave.', 'atheria:bidon_essence'],
  [/^firstaid:/, 'Soins (First Aid)', 'Chaque partie du corps a sa propre vie. Touche H pour ouvrir le menu de santé et soigner la bonne partie.', 'firstaid:bandage'],
  [/^atheria:trousse_soins$/, 'Trousse de soins', 'Soigne mieux que des bandages. Garde-la pour les gros combats.', 'atheria:trousse_soins'],
  [/^farmersdelight:cooking_pot$/, 'Marmite', 'Pose-la sur un feu de camp : les plats nourrissent bien plus que la viande toute seule.', 'farmersdelight:cooking_pot'],
  [/^farmersdelight:.*knife$/, 'Couteau de cuisine', 'Sur une planche à découper, tu tires plus de bouffe des récoltes et des animaux.', 'farmersdelight:iron_knife'],
  [/^sophisticatedbackpacks:.*backpack$/, 'Sac à dos', 'B pour l\'ouvrir sans le poser. Tu peux l\'améliorer (aimant, tri, manger tout seul).', 'sophisticatedbackpacks:backpack'],
  [/^comforts:sleeping_bag_/, 'Sac de couchage', 'Pour dormir dehors sans changer ton point de réapparition.', 'comforts:sleeping_bag_brown'],
  [/^comforts:hammock_/, 'Hamac', 'Pour dormir la journée, au calme.', 'comforts:hammock_brown'],
  [/^create:(cogwheel|shaft|hand_crank|andesite_alloy)$/, 'Mécanique Create', 'Une manivelle fait tourner un engrenage, qui fait tourner une machine. Moulins, scies, presses : tout se construit.', 'create:cogwheel'],
  [/^landmines:/, 'Mine', 'Tu la poses au sol, elle saute quand on marche dessus. Infecté ou pote, elle fait pas la différence.', 'landmines:explosive_landmine'],
  [/^lrtactical:throwable$/, 'Projectile', 'Clic droit pour lancer. Un cocktail Molotov, et tout le groupe d\'infectés crame.', 'lrtactical:throwable'],
  [/^atheria:bon_caf$/, 'Bons CAF', 'L\'argent de Longoni. Eniy vend presque tout contre des bons, et il te rachète tes fragments Spore.', 'atheria:bon_caf'],
  [/^spore:(claw_fragment|armor_fragment|mutated_fiber|mutated_heart)$/, 'Butin Spore', 'Ce que lâchent les infectés. Eniy le rachète, et ça sert à fabriquer l\'équipement Spore.', 'spore:mutated_heart'],
  [/^atheria:echantillon_spore$/, 'Échantillon de spores', 'Les chercheurs en veulent, et Eniy le paye cher.', 'atheria:echantillon_spore'],
  // Zamani (atheria_zamani.js)
  [/^jurassicreborn:dart_gun$/, 'Pistolet à fléchettes', 'Ça tire des fléchettes tranquillisantes : un Zamani touché s\'endort. Endormi, tu peux le nourrir, l\'apprivoiser ou le piquer.', 'jurassicreborn:dart_gun'],
  [/^jurassicreborn:empty_syringe$/, 'Seringue vide', 'Sur un Zamani endormi : une fiole de son sang. Les Goblini payent, et deux fioles font un sérum contre les spores.', 'jurassicreborn:empty_syringe'],
  [/^minecraft:saddle$/, 'Selle', 'Sur un Zamani apprivoisé et adulte : selle en main, clic droit pour monter dessus. Il va là où tu regardes.', 'minecraft:saddle']
]
var CARNET_FAMILLES = [
  // [nom, ids, faiblesse]
  ['Contaminés', ['spore:inf_human', 'spore:inf_villager', 'spore:inf_wanderer', 'spore:inf_player', 'spore:inf_diseased_villager'], 'lents mais nombreux : te laisse pas encercler.'],
  ['Dakouane', ['minecraft:zombie', 'minecraft:husk', 'minecraft:zombie_villager'], 'ils viennent en groupe : recule dans un couloir.'],
  ['Cendreux', ['spore:inf_husk', 'spore:thorn', 'spore:scavenger', 'spore:jagd', 'spore:hollen'], 'ils sortent des cendres : surveille le sol gris.'],
  ['Noyés', ['spore:inf_drowned', 'minecraft:drowned', 'spore:naiad', 'spore:bloater', 'spore:nuclea'], 'te bats pas dans l\'eau.'],
  ['Rôdeurs', ['spore:stalker'], 'ils attaquent par derrière : garde un mur dans ton dos.'],
  ['Chimiks', ['spore:braiomil'], 'ils entendent tout : avance accroupi.'],
  ['Sirènes', ['spore:howler'], 'leur cri ramène la horde : tue-les en premier.'],
  ['Pleureuses', ['spore:inf_witch', 'spore:inebriater'], 'elles t\'empoisonnent : garde du lait ou un antidote.'],
  ['Cracheurs', ['spore:spitter', 'spore:mephitic', 'spore:gorgon'], 'ils crachent de loin : approche à couvert.'],
  ['Gonflés', ['spore:volatile', 'spore:busser', 'spore:griefer'], 'ils explosent : tire de loin.'],
  ['Sauteurs', ['spore:leaper', 'spore:slasher', 'spore:scamper'], 'ils sautent : un fusil à pompe les calme.'],
  ['Blouses', ['spore:inf_hazmat', 'spore:chemist', 'spore:conductor', 'spore:lacerator', 'spore:plagued'], 'ils sortent des labos : mets un masque.'],
  ['Soldats de la ICE', ['spore:inf_pillager', 'spore:inf_vindicator', 'spore:knight', 'spore:hvindicator', 'spore:inquisitor', 'spore:hevoker'], 'blindés : vise la tête et prends des balles perforantes.'],
  ['Koro', ['spore:brute', 'spore:gargoyle', 'spore:ogre', 'spore:protector', 'spore:brot'], 'très costauds : à plusieurs, ou laisse tomber.'],
  ['Hyper du froid', ['spore:wendigo', 'spore:grober'], 'en haut du Bénara : prévois de quoi te couvrir, et de quoi te battre.']
]

function atheriaCarnetListe(p, cle) {
  var s = String(p.persistentData.getString(cle) || '')
  return s ? s.split('|') : []
}

function atheriaCarnetNoter(p, cle, nom) {
  var l = atheriaCarnetListe(p, cle)
  if (l.indexOf(nom) >= 0) return false
  l.push(nom)
  p.persistentData.putString(cle, l.join('|'))
  return true
}

PlayerEvents.inventoryChanged(event => {
  var p = event.player
  if (!p || event.item.isEmpty()) return
  var id = String(event.item.id)
  for (var i = 0; i < CARNET_OBJETS.length; i++) {
    var o = CARNET_OBJETS[i]
    if (!o[0].test(id)) continue
    if (atheriaCarnetNoter(p, 'atheria_carnet_objets', o[1])) {
      routeXp(p, 10)
      atheriaHud(p, { t: 'note', titre: o[1], texte: o[2] })
      p.server.runCommandSilent('playsound minecraft:item.book.page_turn player ' + p.username + ' ~ ~ ~ 0.8 1')
    }
    return
  }
})

EntityEvents.death(event => {
  var src = event.source
  var p = src ? src.player : null
  if (!p || !p.isPlayer()) return
  var id = '' + event.entity.getEncodeId()
  for (var i = 0; i < CARNET_FAMILLES.length; i++) {
    var f = CARNET_FAMILLES[i]
    if (f[1].indexOf(id) < 0) continue
    if (atheriaCarnetNoter(p, 'atheria_carnet_familles', f[0])) {
      routeXp(p, 20)
      var n = atheriaCarnetListe(p, 'atheria_carnet_familles').length
      atheriaHud(p, { t: 'note', titre: f[0], compte: n + '/' + CARNET_FAMILLES.length, texte: f[2] })
      p.server.runCommandSilent('playsound minecraft:item.book.page_turn player ' + p.username + ' ~ ~ ~ 0.8 1')
    }
    return
  }
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('carnet').executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    var objets = atheriaCarnetListe(p, 'atheria_carnet_objets'), familles = atheriaCarnetListe(p, 'atheria_carnet_familles')
    // Le carnet animé du mod atheria_hud s'ouvre à l'écran ; le chat ne sert plus qu'en secours
    if (typeof atheriaHud === 'function') {
      atheriaHud(p, { t: 'carnet', json: JSON.stringify({
        familles: CARNET_FAMILLES.map(f => [f[0], familles.indexOf(f[0]) >= 0 ? f[2] : null, f[1][0]]),
        objets: CARNET_OBJETS.filter(o => objets.indexOf(o[1]) >= 0).map(o => [o[1], o[2], o[3] || null]),
        // bestiaire de Zamani (atheria_zamani.js)
        zamani: typeof ZAMANI_ESPECES == 'undefined' ? undefined : ZAMANI_ESPECES.map(e => [e[1], zamaniVues(p).indexOf(e[0]) >= 0 ? zamaniTexte(e) : null, 'jurassicreborn:' + e[0]]),
        paliers: typeof ZAMANI_PALIERS == 'undefined' ? undefined : ZAMANI_PALIERS.map(pl => [pl[0], pl[1], zamaniVues(p).length >= pl[0]]),
        totalObjets: CARNET_OBJETS.length
      }) })
      return 1
    }
    p.tell(Text.gold('— Carnet du survivant —'))
    p.tell(Text.yellow('Familles d\'infectés : ' + familles.length + '/' + CARNET_FAMILLES.length))
    CARNET_FAMILLES.forEach(f => p.tell(familles.indexOf(f[0]) >= 0 ? Text.gray('  ' + f[0] + ' : ' + f[2]) : Text.darkGray('  ???')))
    p.tell(Text.yellow('Matériel découvert : ' + objets.length + '/' + CARNET_OBJETS.length))
    CARNET_OBJETS.forEach(o => { if (objets.indexOf(o[1]) >= 0) p.tell(Text.gray('  ' + o[1] + ' : ' + o[2])) })
    return 1
  }))
})
