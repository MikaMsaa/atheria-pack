import json,re,os
t=open(r'C:\Users\El-Afdal\.claude\projects\C--Users-El-Afdal-Desktop-Atheria-Zombie-Edition\d34b37a0-b480-4490-84bc-48f9dc72117c.jsonl',encoding='utf8')
done=False
for l in t:
    if 'serie_passe2.json ===' not in l or done: continue
    o=json.loads(l); c=(o.get('message') or {}).get('content') or ''
    if not isinstance(c,str): c=''.join(x.get('text','') for x in c if isinstance(x,dict))
    i=c.find('=== serie_passe2.json ===')
    if i<0: continue
    d,_=json.JSONDecoder().raw_decode(c[c.index('[{',i):])
    open('serie_passe2.json','w',encoding='utf8').write(json.dumps(d,ensure_ascii=False)); done=True
    print(len(d),[x['id'] for x in d],len(d[6]['cmds']))
assert done
s=open('zz_captures_accueil-passe2.js',encoding='utf-8-sig').read()
def r(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
r("id.indexOf('pc_t_') == 0","id.indexOf('pc_t') == 0")
r("captCmd(('' + cmds.get(i)).replace('@moi', moi))","{ var cc = ('' + cmds.get(i)).replace('@moi', moi); if (cc.indexOf('atheria_accueil') == 0) captCmdVu(cc); else captCmd(cc) }")
r("function captPret","""// commandes dont la sortie doit apparaitre dans le journal : lancees au nom du joueur, niveau 4
function captCmdVu(c) {
  var srv = Client.getSingleplayerServer(); if (!srv) return
  srv.execute(() => { var sp = srv.getPlayerList().getPlayers().get(0); console.info('[CAPT] cmd joueur ' + c); srv.getCommands().performPrefixedCommand(sp.createCommandSourceStack().withPermission(4), c) })
}
function captPret""")
# mob spawn filtre chien : la commande etat doit se voir
M=r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-test-accueil\minecraft\kubejs'
open('zz_captures_accueil-passe3.js','w',encoding='utf8').write(s)
open(M+r'\client_scripts\zz_captures_accueil.js','w',encoding='utf8').write(s)
f=open(M+r'\startup_scripts\zz_fps_menu.js.desactive',encoding='utf-8-sig').read()
f=f.replace("  FPSM.t++","  if (!FPSM.vu) return\n  FPSM.t++").rstrip()
f=f[:-2].rstrip()+"\n  if (FPSM.t == 400) console.info('[CAPT] fini 17 menu')\n})\n"
open(M+r'\startup_scripts\zz_fps_menu.js','w',encoding='utf8').write(f); print(f)
p=open('pilote-d.ps1',encoding='utf-8-sig').read()
def q(a,b):
    global p
    assert a in p,a; p=p.replace(a,b)
q(r'$S="$O\sortie"',r'$S="$O\sortie-passe2"')
q("""if(Get-Process javaw -ea SilentlyContinue){ throw 'un javaw tourne deja' }""","""if(Get-Process javaw -ea SilentlyContinue | ? {$_.WorkingSet64 -gt 1GB}){ throw 'un javaw tourne deja' }
 $sc="$M\screenshots"; if(Test-Path "$sc\capt_pc_centre.png"){ Rename-Item $sc 'screenshots-passe2a'; New-Item -ItemType Directory $sc | Out-Null }""")
i=p.index("function Jeu"); j=p.index("\n",i)
p=p[:i]+r"""function Jeu { $d=@($script:pp.Id); $all=Get-CimInstance Win32_Process; for($k=0;$k -lt 4;$k++){ $d+=@($all|?{$d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId}|%{$_.ProcessId}) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }"""+p[j:]
q("$pp=Start-Process","$script:pp=Start-Process")
q("-PassThru\n","-PassThru\n $bg=Start-Process conhost.exe -ArgumentList '--headless','powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',\"`\"$O\arriere-plan2.ps1`\"\",$PID -PassThru\n")
i=p.index(" while((Get-Date) -lt $fin"); j=p.index("\n",i); w=p[i:j]
i2=w.index("Start-Sleep 5;")+len("Start-Sleep 5;")
w=w[:i2]+r""" $lg=Log; if($vu -and (Get-Item "$M\logs\latest.log" -ea SilentlyContinue).CreationTime -and $lg -match 'joined the game' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0 -and $neuf){ $jar=(Get-Item "$M\mods\atheria_accueil-1.0.0.jar").Length; $sp=Select-String -Path "$M\kubejs\server_scripts\atheria_spawn_sur.js" -SimpleMatch 'guardvillagers|atheria_accueil' -Quiet; J "jar $jar spawn_sur $sp"; if($jar -lt 22MB -or -not $sp){ throw 'nouvelle version pas installee' }; Start-Sleep 30; Set-Content $go 'auto' }; if($vu -and -not $neuf -and $lg -and $lg -notmatch 'joined the game' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0.AddSeconds(20)){ $neuf=$true };"""+w[i2:]
p=p[:i]+w+p[j:]
i=p.index("$L -Raw") ; 
q("J 'FIN_PILOTE'","""foreach($x in 'client_scripts\zz_captures_accueil.js','startup_scripts\zz_fps_menu.js'){ if(Test-Path "$M\kubejs\$x"){ Rename-Item "$M\kubejs\$x" ((Split-Path $x -Leaf)+'.desactive-passe3') } }
 foreach($x in @("$O\go.txt","$M\kubejs\capt\cmd.json")){ if(Test-Path $x){ Rename-Item $x ((Split-Path $x -Leaf)+'.passe3') } }
 J 'FIN_PILOTE'""")
# son
open('pilote-f.ps1','w',encoding='utf-8-sig').write(p)
a=open('arriere-plan.ps1',encoding='utf-8-sig').read()
a="param([int]$Pilote)\n"+a
a=a.replace("while((Get-Date) -lt $fin){","$n=0;$ids=@()\nwhile((Get-Date) -lt $fin -and (Get-Process -Id $Pilote -ea SilentlyContinue)){\n if($n++ % 10 -eq 0){ $all=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId; $ids=@($Pilote); for($k=0;$k -lt 5;$k++){ $ids+=@($all|?{$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId}|%{$_.ProcessId}) } }")
a=a.replace("? { $_.MainWindowHandle -ne 0 }","? { $_.MainWindowHandle -ne 0 -and $ids -contains $_.Id }")
a=a.replace("Get-Process javaw -ea","Get-Process javaw,java -ea")
k=a.index(" if(Test-Path"); m=a.index("\n",k); a=a[:k]+a[m+1:]
open('arriere-plan2.ps1','w',encoding='utf-8-sig').write(a); print(a); print(p)
S=r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\captures-chargement-dh\pilote-f.ps1'
json.dump(dict(nom='captures-accueil-passe2',fil='accueil',type='script',script=S,arguments=[],verrou='script',client=True,priorite=5,ram_mo=5500,duree_max_min=75,attente_max_min=600,note='12 captures + test du chien, instance Atheria-test-accueil'),open('job-passe2.json','w'))
