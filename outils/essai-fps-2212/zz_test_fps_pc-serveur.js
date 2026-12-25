// ESSAI FPS PC (jamais dans le pack). Longoni, porte du district, regard au sud.
var TFP = { t0: -1 }
ServerEvents.tick(e => {
  var s = e.server
  if (s.players.size() == 0) return
  if (TFP.t0 < 0) TFP.t0 = s.tickCount + 1200
  var t = s.tickCount - TFP.t0, c = x => s.runCommandSilent(x)
  if (t == 0) { c('gamerule doDaylightCycle false'); c('gamerule doMobSpawning false'); c('gamerule doWeatherCycle false'); c('time set 13000'); c('weather clear'); c('gamemode creative @a'); console.info('[FPS] phase A clair') }
  if (t >= 0 && t < 3700 && t % 100 == 0) c('tp @a 2493 67 -2952 0 5')
  if (t == 900) { c('weather thunder 100000'); console.info('[FPS] phase B orage') }
  if (t == 2100) { for (var k = 0; k < 40; k++) c('summon minecraft:zombie ' + (2480 + (k % 8) * 3.5) + ' 66 ' + (-2935 + Math.floor(k / 8) * 4) + ' {NoAI:1b,PersistenceRequired:1b,Tags:["tfps"]}'); console.info('[FPS] phase C orage + 40 zombies') }
  if (t == 3300) { c('kill @e[tag=tfps]'); c('weather clear'); console.info('[FPS] fin') }
})
