// ESSAI PC 23/12 (jamais dans le pack) : charge APRES zz_beta_client.js (robot). Ajoute, juste avant l'etape « fin » du robot,
// dans la MEME partie : le cycle FPS A/B/C sans film, le meme cycle filme, puis le losange de quete vu de loin et de pres en survie (HUD).
// Memes positions, durees et lignes [FPS] que server-zz_test_fps_pc.js (analyser-fps.py les lit) ; les mesures [FPSL] viennent de
// client-zz_test_fps_pc.js. Cycle 1 = mesure, cycle 2 = film (les i/s du cycle 2 ne comptent pas).
function zfTenir() { zCmd('tp @s 2493 67 -2952 0 5') }
function zfCycle(n, film) {
  return [
    S('fps ' + n + ' preparation', () => { zToutLacher(); try { Client.setScreen(null) } catch (x) {} ; zCmd('effect clear @s'); zCmd('gamerule doDaylightCycle false'); zCmd('gamerule doMobSpawning false'); zCmd('gamerule doWeatherCycle false'); zCmd('kill @e[type=minecraft:zombie,distance=..80]'); zCmd('gamemode creative @s'); zCmd('time set 13000'); zCmd('weather clear'); zfTenir() }, { w: 200 }),
    S('fps ' + n + ' A clair', () => { zfTenir(); console.info('[FPS] cycle ' + n + (film ? ' film' : ' mesure')); if (film) zFilm('fps_apres_film', 240); console.info('[FPS] phase A clair') }, { w: 900, shot: 'fps' + n + '_A_fin' }),
    S('fps ' + n + ' B orage', () => { zfTenir(); zCmd('weather thunder 100000'); console.info('[FPS] phase B orage') }, { w: 1200, shot: 'fps' + n + '_B_fin' }),
    S('fps ' + n + ' C zombies', () => { zfTenir(); for (var k = 0; k < 40; k++) zCmd('summon minecraft:zombie ' + (2480 + (k % 8) * 3.5) + ' 66 ' + (-2935 + Math.floor(k / 8) * 4) + ' {NoAI:1b,PersistenceRequired:1b,Tags:["tfps"]}'); console.info('[FPS] phase C orage + 40 zombies') }, { w: 1200, shot: 'fps' + n + '_C_fin' }),
    S('fps ' + n + ' fin', () => { zCmd('kill @e[tag=tfps]'); zCmd('weather clear'); console.info('[FPS] fin') }, { w: 60 })
  ]
}
var ZF_AJOUT = [].concat(zfCycle(1, false), zfCycle(2, true), [
  S('losange loin', () => { zCmd('time set 6000'); zCmd('gamemode survival @s'); zCmd('effect give @s minecraft:resistance 120 4 true'); zCmd('effect give @s minecraft:saturation 120 1 true'); zCmd('effect give @s minecraft:regeneration 120 1 true'); zCmd('tp @s 2480 76 -2824 180 3'); console.info('[FPS] repere loin') }, { w: 400, shot: 'repere_loin_hud' }),
  S('losange pres', () => { zCmd('tp @s 2480 70 -2904 180 4'); console.info('[FPS] repere pres') }, { w: 300, shot: 'repere_pres_hud', fin: () => { zFilmFin(); zCmd('gamemode creative @s'); console.info('[FPS] termine') } })
])
if (typeof ETAPES != 'undefined' && ETAPES.length && ETAPES[ETAPES.length - 1].n == 'fin') { var zfFin = ETAPES.pop(); ZF_AJOUT.forEach(e => ETAPES.push(e)); ETAPES.push(zfFin); console.info('[BETA] FPS ajoute : ' + ZF_AJOUT.length + ' etapes avant fin, ' + ETAPES.length + ' en tout') }
else console.info('[BETA] ERREUR FPS : etapes du robot introuvables, rien ajoute')
