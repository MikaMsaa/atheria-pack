// ESSAI FPS PC (jamais dans le pack). Longoni, porte du district, regard au sud.
// 23/12 : meme deroule que zz_test_fps_pc-serveur.js (phases A clair 45 s, B orage 60 s, C orage + 40 zombies 60 s, puis « fin »),
// suivi d'une phase H : le losange de quete vu de loin (130 m) puis de pres (50 m), en survie pour voir tout le HUD.
var TFP = { t0: -1 }
ServerEvents.tick(e => {
  var s = e.server
  if (s.players.size() == 0) return
  if (TFP.t0 < 0) TFP.t0 = s.tickCount + 1200
  var t = s.tickCount - TFP.t0, c = x => s.runCommandSilent(x)
  if (t == 0) { c('gamerule doDaylightCycle false'); c('gamerule doMobSpawning false'); c('gamerule doWeatherCycle false'); c('time set 13000'); c('weather clear'); c('gamemode creative @a'); console.info('[FPS] phase A clair') }
  if (t >= 0 && t < 3300 && t % 100 == 0) c('tp @a 2493 67 -2952 0 5')
  if (t == 900) { c('weather thunder 100000'); console.info('[FPS] phase B orage') }
  if (t == 2100) { for (var k = 0; k < 40; k++) c('summon minecraft:zombie ' + (2480 + (k % 8) * 3.5) + ' 66 ' + (-2935 + Math.floor(k / 8) * 4) + ' {NoAI:1b,PersistenceRequired:1b,Tags:["tfps"]}'); console.info('[FPS] phase C orage + 40 zombies') }
  if (t == 3300) { c('kill @e[tag=tfps]'); c('weather clear'); console.info('[FPS] fin') }
  // phase H : repere de quete (cible ch1_1 = Rayek, 2480 66.9 -2954 dans quetes_cibles.json)
  if (t == 3340) { c('time set 6000'); c('gamemode survival @a'); c('effect give @a minecraft:resistance 120 4 true'); c('effect give @a minecraft:saturation 120 1 true'); c('effect give @a minecraft:regeneration 120 1 true') }
  if (t >= 3360 && t < 3760 && t % 40 == 0) c('tp @a 2480 76 -2824 180 3')
  if (t == 3360) console.info('[FPS] repere loin')
  if (t >= 3760 && t < 4060 && t % 40 == 0) c('tp @a 2480 70 -2904 180 4')
  if (t == 3760) console.info('[FPS] repere pres')
  if (t == 4060) { c('gamemode creative @a'); console.info('[FPS] termine') }
})
