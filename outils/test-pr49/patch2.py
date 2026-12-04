p = 'instances/Atheria-test-PR49/minecraft/kubejs/client_scripts/zz_pr49.js'
s = open(p, encoding='utf8').read()
aide = '''function pIris(on) { try { var A = Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance(); A.getConfig().setShadersEnabledAndApply(on); console.info('[PR49] shaders ' + on + ' -> actif=' + A.isShaderPackInUse()) } catch (e) { console.info('[PR49] ERREUR iris ' + e) } }
function pMains(q) { console.info('[PR49] mains ' + q + ' main=' + Client.player.getMainHandItem() + ' secondaire=' + Client.player.getOffhandItem()) }
function pFov(q) { console.info('[PR49] fov ' + q + ' ' + Client.gameRenderer.getFov(Client.gameRenderer.getMainCamera(), 1.0, true)) }
function pStep'''
s = s.replace('function pStep', aide, 1)
s = s.replace("pStep('ecran-jour', 40, () => { Client.setScreen(null); pTp(P49.ox, P49.oz, 180, 5) }, { shot: '01_decor_jour' }),",
"""pStep('ecran-jour', 40, () => { Client.setScreen(null); pTp(P49.ox, P49.oz, 180, 5); pIris(true) }, { shot: '01_decor_jour' }),
  pStep('main-N', 30, () => { pCmd('gamemode survival @s'); pCmd('clear @s'); pCmd('item replace entity @s hotbar.0 with minecraft:torch'); Client.player.getInventory().selected = 0 }),
  pStep('main-N2', 30, () => { pMains('avant N'); console.info('[PR49] TOUCHE n') }), pStep('main-N3', 10, () => pMains('apres N')),
  pStep('zoom', 40, () => { pCmd('clear @s'); pFov('sans zoom'); console.info('[PR49] SOURIS5 bas') }), pStep('zoom2', 40, () => pFov('bouton 5 tenu'), { shot: '01b_zoom_bouton5' }), pStep('zoom3', 30, () => console.info('[PR49] SOURIS5 haut')), pStep('zoom4', 10, () => pFov('bouton 5 lache')),""")
# Home : relever / baisser les lunettes, pendant la vision nocturne
s = s.replace("pStep('film-off', 60, () => console.info('[PR49] FILMFIN')),",
"""pStep('film-off', 60, () => console.info('[PR49] FILMFIN')),
  pStep('home', 60, () => { pVis('avant Home'); console.info('[PR49] TOUCHE home') }, { shot: '03b_apres_home' }), pStep('home2', 10, () => pVis('apres Home 1')),
  pStep('home3', 60, () => { pCam(3); Client.options.hideGui = true }, { shot: '03c_lunettes_home_3e' }), pStep('home4', 60, () => { pCam(1); Client.options.hideGui = false; console.info('[PR49] TOUCHE home') }), pStep('home5', 10, () => pVis('apres Home 2')),""")
# Tenues IZ : 4 couleurs de face pour le drapeau
s = s.replace("pStep('armure2', 60, () => pCam(2), { shot: '07_armure_dos' }),",
"""pStep('armure2', 60, () => pCam(2), { shot: '07_armure_dos' }),
  pStep('iz-ops', 60, () => { ['head', 'chest', 'legs', 'feet'].forEach((x, i) => pCmd('item replace entity @s armor.' + x + ' with fracturepoint:iz_' + ['helmet', 'chestplate', 'leggings', 'boots'][i] + '_ops')); pCam(3) }, { shot: '07b_iz_ops' }),
  pStep('iz-urban', 60, () => { ['head', 'chest', 'legs', 'feet'].forEach((x, i) => pCmd('item replace entity @s armor.' + x + ' with fracturepoint:iz_' + ['helmet', 'chestplate', 'leggings', 'boots'][i] + '_urban')) }, { shot: '07c_iz_urban' }),
  pStep('iz-desert', 60, () => { ['head', 'chest', 'legs', 'feet'].forEach((x, i) => pCmd('item replace entity @s armor.' + x + ' with fracturepoint:iz_' + ['helmet', 'chestplate', 'leggings', 'boots'][i] + '_desert')) }, { shot: '07d_iz_desert' }),
  pStep('iz-snow', 60, () => { ['head', 'chest', 'legs', 'feet'].forEach((x, i) => pCmd('item replace entity @s armor.' + x + ' with fracturepoint:iz_' + ['helmet', 'chestplate', 'leggings', 'boots'][i] + '_snow')) }, { shot: '07e_iz_snow' }),
  pStep('iz-dos', 60, () => pCam(2), { shot: '07f_iz_snow_dos' }),""")
# Wakes avec et sans shader
s = s.replace("pStep('w-off2', 60, () => pDis(true)), pStep('fps-w4', 200, () => {}, { fps: 'Wakes coupe (2e)' }), pStep('w-fin', 40, () => pDis(false), { shot: '13_sillage_2' }),",
"""pStep('w-off2', 60, () => pDis(true)), pStep('fps-w4', 200, () => {}, { fps: 'Wakes coupe (2e)' }), pStep('w-fin', 40, () => pDis(false), { shot: '13_sillage_2' }),
  pStep('sans-shader', 200, () => pIris(false), { shot: '14_sillage_sans_shader' }), pStep('fps-s1', 200, () => {}, { fps: 'sans shader, Wakes actif' }),
  pStep('s-off', 60, () => pDis(true)), pStep('fps-s2', 200, () => {}, { fps: 'sans shader, Wakes coupe' }),
  pStep('s-on', 60, () => pDis(false)), pStep('fps-s3', 200, () => {}, { fps: 'sans shader, Wakes actif (2e)' }), pStep('s-fin', 200, () => pIris(true)),""")
assert s.count('pIris') >= 4 and 'TOUCHE home' in s and 'SOURIS5' in s and 'iz-snow' in s, 'patch incomplet'
open(p, 'w', encoding='utf8').write(s)

q = 'outils/test-pr49/pilote.ps1'
t = open(q, encoding='utf8').read()
t = t.replace("""   elseif($x -match '^FILM (\\w+)')""",
"""   elseif($x -match '^TOUCHE n'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x4E,[IntPtr](1 -bor (49 -shl 16))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x4E,[IntPtr]([long]0xC0000001 -bor (49 -shl 16))) }
   elseif($x -match '^TOUCHE home'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x24,[IntPtr](1 -bor (71 -shl 16) -bor (1 -shl 24))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x24,[IntPtr]([long]0xC0000001 -bor (71 -shl 16) -bor (1 -shl 24))) }
   elseif($x -match '^SOURIS5 bas'){ [void][Wq]::PostMessage($h,0x20B,[IntPtr]((2 -shl 16) -bor 0x40),[IntPtr]((540 -shl 16) -bor 960)) }
   elseif($x -match '^SOURIS5 haut'){ [void][Wq]::PostMessage($h,0x20C,[IntPtr](2 -shl 16),[IntPtr]((540 -shl 16) -bor 960)) }
   elseif($x -match '^FILM (\\w+)')""")
t = t.replace('AddMinutes(32)', 'AddMinutes(38)')
assert 'SOURIS5 haut' in t and 'TOUCHE home' in t, 'pilote'
open(q, 'w', encoding='utf8').write(t)
print('ok')
