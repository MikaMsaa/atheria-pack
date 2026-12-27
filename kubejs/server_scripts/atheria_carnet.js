// Atheria - carnet du survivant (Mika 22/11, idée validée) : découvrir le pack en jouant, sans lire de guide.
//  - la première fois qu'un joueur obtient un objet clé d'un mod, une phrase lui dit à quoi il sert ;
//  - la première fois qu'il abat un infecté d'une famille, le carnet note la famille et sa faiblesse ;
//  - /carnet montre ce qui est découvert (objets et familles), avec ce qui reste à trouver.
var CARNET_OBJETS = [
  // [motif d'identifiant, nom, conseil, illustration du carnet (objet, avec ses données TaCZ au besoin)]
  [/^tacz:modern_kinetic_gun$/, 'Arme à feu', 'R pour recharger. Sans silencieux, chaque tir s\'entend de loin, et les infectés viennent au bruit.', 'tacz:modern_kinetic_gun|{GunId:"tacz:glock_17"}'],
  [/^tacz:ammo$/, 'Munitions', 'Y en a pas beaucoup. Vise la tête : une balle dans la tête en vaut 2 ou 3 dans le corps. Tu peux aussi en fabriquer à l\'établi d\'armurier (TaCZ) avec de la poudre et du métal.', 'tacz:ammo|{AmmoId:"tacz:9mm"}'],
  [/^tacz:gun_smith_table$/, 'Établi d\'armurier', 'Pour fabriquer armes, munitions et accessoires (silencieux, viseurs). Pose-le dans ta base.', 'tacz:gun_smith_table'],
  [/^tacz:attachment$/, 'Accessoire d\'arme', 'Ça se monte sur une arme depuis l\'inventaire. Avec un silencieux, t\'attires pas la horde.'],
  [/gas_mask$/, 'Masque à gaz', 'Avec un filtre, il te protège dans la zone contaminée et pendant les tempêtes de cendres.', 'spore:gas_mask'],
  [/^atheria:filtre$/, 'Filtre', 'Il se visse tout seul sur ton masque quand l\'air devient toxique. Il s\'use, pense à en garder.', 'atheria:filtre'],
  [/^atheria:bidon_essence$/, 'Bidon d\'essence', 'Pour remplir le réservoir d\'un véhicule. Un bidon vide, tu le remplis en siphonnant une épave.', 'atheria:bidon_essence'],
  [/^firstaid:/, 'Soins (First Aid)', 'Chaque partie du corps a sa propre vie. Le menu de santé (touche J, sauf si tu l\'as changée) soigne la bonne partie.', 'firstaid:bandage'],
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
  [/^jurassicreborn:empty_syringe$/, 'Seringue vide', 'Sur un Zamani endormi : une fiole de son sang. Les Goblini payent, et 2 fioles font un sérum contre les spores.', 'jurassicreborn:empty_syringe'],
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

// Revue du prologue (11/12) : l'équipement de départ apporte quatre objets clés d'un coup (soins, sac à dos, sac de
// couchage, bons), et leurs quatre notes défilaient à la suite juste après les deux fiches de quête et la leçon sur
// la soif : sept informations en 90 s pour quelqu'un qui n'a jamais joué. Pendant la première heure de jeu, les notes
// d'objets attendent donc leur tour : une à la fois, au calme (ni dialogue ni cinématique), 60 s après la précédente
// et 45 s après une leçon du didacticiel. La file est gardée dans les données du joueur. Après la première heure,
// rien ne change : la note sort tout de suite.
var CARNET_FILE = { periode: 40, ecartMs: 60000, ecartAncienMs: 12000, apresLeconMs: 45000, apresAideMs: 15000, dernier: {}, montre: {} }

function atheriaCarnetMontrer(p, o) {
  if (!atheriaCarnetNoter(p, 'atheria_carnet_objets', o[1])) return
  routeXp(p, 10)
  CARNET_FILE.montre[String(p.username)] = Date.now()
  atheriaHud(p, { t: 'note', titre: o[1], texte: o[2] })
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:item.book.page_turn player @s ~ ~ ~ 0.8 1')
  console.info('[Atheria carnet] ' + p.username + ' : note « ' + o[1] + ' »')
}

PlayerEvents.inventoryChanged(event => {
  var p = event.player
  if (!p || event.item.isEmpty()) return
  var id = String(event.item.id)
  for (var i = 0; i < CARNET_OBJETS.length; i++) {
    var o = CARNET_OBJETS[i]
    if (!o[0].test(id)) continue
    if (atheriaCarnetListe(p, 'atheria_carnet_objets').indexOf(o[1]) >= 0) return
    // Revue du chapitre 1 (11/12) : après la première heure la note sortait à l'instant même, donc par-dessus la fiche
    // de la quête qui venait de donner l'objet (arme et munitions de Kayssi : fiche, deux notes et radio ensemble).
    // Tout le monde passe maintenant par la file : le débutant attend 60 s entre deux notes, les autres attendent
    // seulement que les fiches de quête soient passées, puis 12 s entre deux notes.
    var debutant = typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p)
    var file = atheriaCarnetListe(p, 'atheria_carnet_file')
    if (file.indexOf(o[1]) < 0) {
      // première note de la file d'un débutant : elle laisse passer la fiche de quête (50 s)
      if (!file.length && debutant) CARNET_FILE.dernier[p.username] = Date.now() - 10000
      file.push(o[1])
      p.persistentData.putString('atheria_carnet_file', file.join('|'))
    }
    return
  }
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % CARNET_FILE.periode != 7) return
  server.players.forEach(p => {
    try {
      var file = atheriaCarnetListe(p, 'atheria_carnet_file')
      if (!file.length) return
      var n = String(p.username), now = Date.now()
      var debutant = typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p)
      if (debutant) {
        if (typeof ppasLibre === 'function' && !ppasLibre(p)) return
        // après une reconnexion ou un rechargement des scripts : on repart d'une attente de 50 s, pas d'une note immédiate
        if (!CARNET_FILE.dernier[n]) { CARNET_FILE.dernier[n] = now - 10000; return }
        if (CARNET_FILE.dernier[n] && now - CARNET_FILE.dernier[n] < CARNET_FILE.ecartMs) return
        if (typeof DIDA !== 'undefined' && DIDA.dernier[n] && now - DIDA.dernier[n] < CARNET_FILE.apresLeconMs) return
        // une aide des premiers pas (ligne au centre) vient de sortir : la note attend qu'elle soit lue
        if (typeof PPAS !== 'undefined' && PPAS.dernier[n] && now - PPAS.dernier[n] < CARNET_FILE.apresAideMs) return
      } else {
        if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return
        try { if (typeof ZOOM === 'object' && ZOOM.Protection.protege(p)) return } catch (e) { }
        if (CARNET_FILE.dernier[n] && now - CARNET_FILE.dernier[n] < CARNET_FILE.ecartAncienMs) return
      }
      // une fiche de quête est à l'écran : la note attend qu'elle soit passée
      if (typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p)) return
      var nom = file.shift()
      p.persistentData.putString('atheria_carnet_file', file.join('|'))
      CARNET_FILE.dernier[n] = now
      // la prochaine leçon du didacticiel attend 45 s elle aussi
      if (typeof DIDA !== 'undefined') DIDA.dernier[n] = Math.max(DIDA.dernier[n] || 0, now - (DIDA.pauseDebutantSec * 1000 - CARNET_FILE.apresLeconMs))
      for (var i = 0; i < CARNET_OBJETS.length; i++) if (CARNET_OBJETS[i][1] === nom) { atheriaCarnetMontrer(p, CARNET_OBJETS[i]); break }
    } catch (e) {
      console.warn('[Atheria carnet] file des notes : ' + e)
    }
  })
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
      // pendant l'attaque de Longoni la famille est notée dans le carnet sans s'afficher : chaque vague présente déjà ses créatures
      if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return
      if (typeof atheriaChmPris === 'function' && atheriaChmPris(p)) return   // de même pendant la nuit du CHM
      if (typeof atheriaRallyePris === 'function' && atheriaRallyePris(p)) return   // et au volant, pendant le rallye
      atheriaHud(p, { t: 'note', titre: f[0], compte: n + '/' + CARNET_FAMILLES.length, texte: f[2] })
      p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:item.book.page_turn player @s ~ ~ ~ 0.8 1')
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
